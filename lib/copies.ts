import "server-only";
import type { PoolClient } from "pg";
import { query, transaction, uniqueViolation } from "./db";
import { cleanText, done, fail, isId, textLength } from "./input";
import { COPIES_WITH_LOAN, COPY_STATE, RU } from "./sql";
import type { CopyState, Result, StaffCopy } from "./types";

const MAX_NOTE = 1000;
const NOT_FOUND = "Экземпляр не найден. Обновите страницу";

export async function listCopies(f: { gameId?: number; state?: CopyState } = {}): Promise<StaffCopy[]> {
  if (f.gameId !== undefined && !isId(f.gameId)) return [];
  return query<StaffCopy>(
    `SELECT * FROM (
       SELECT c.id, c.inventory_no AS "inventoryNo", ${COPY_STATE} AS state, l.due_on AS "dueOn",
              c.game_id AS "gameId", g.title AS "gameTitle", c.note,
              l.id AS "loanId", l.member_id AS "memberId", m.name AS "memberName"
       FROM ${COPIES_WITH_LOAN}
       JOIN games g ON g.id = c.game_id
       LEFT JOIN members m ON m.id = l.member_id
     ) x
     WHERE ($1::int IS NULL OR "gameId" = $1) AND ($2::text IS NULL OR state = $2)
     ORDER BY "gameTitle" ${RU}, "inventoryNo" ${RU}`,
    [f.gameId ?? null, f.state ?? null],
  );
}

/**
 * Блокирует экземпляр и возвращает его состояние. Состояние читается вторым запросом:
 * после ожидания блокировки нужен свежий снимок, иначе не видно чужую выдачу.
 */
export async function lockCopy(client: PoolClient, id: number): Promise<CopyState | null> {
  const locked = await client.query("SELECT 1 FROM copies WHERE id = $1 FOR UPDATE", [id]);
  if (!locked.rowCount) return null;
  const { rows } = await client.query<{ state: CopyState }>(
    `SELECT ${COPY_STATE} AS state FROM ${COPIES_WITH_LOAN} WHERE c.id = $1`,
    [id],
  );
  return rows[0].state;
}

export async function createCopy(input: { gameId: number; inventoryNo: string }): Promise<Result<{ id: number }>> {
  if (!isId(input.gameId)) return fail("Игра не найдена. Обновите страницу", "gameId");
  const inventoryNo = cleanText(input.inventoryNo);
  if (!inventoryNo) return fail("Укажите инвентарный номер", "inventoryNo");
  if (textLength(inventoryNo) > 20) return fail("Инвентарный номер длиннее 20 символов, сократите его", "inventoryNo");
  try {
    const [copy] = await query<{ id: number }>(
      "INSERT INTO copies (game_id, inventory_no) SELECT id, $2 FROM games WHERE id = $1 RETURNING id",
      [input.gameId, inventoryNo],
    );
    return copy ? { ok: true, data: copy } : fail("Игра не найдена. Обновите страницу", "gameId");
  } catch (error) {
    if (uniqueViolation(error) !== "copies_inventory_unique") throw error;
    return fail("Экземпляр с таким номером уже есть. Укажите другой номер", "inventoryNo");
  }
}

async function changeStatus(
  id: number,
  refuse: (state: CopyState) => string | null,
  status: "ready" | "service" | "retired",
  note?: string,
): Promise<Result> {
  if (!isId(id)) return fail(NOT_FOUND);
  return transaction(async (client) => {
    const state = await lockCopy(client, id);
    if (!state) return fail(NOT_FOUND);
    if (state === "loaned" || state === "overdue") return fail("Игра на руках. Сначала примите возврат");
    const reason = refuse(state);
    if (reason) return fail(reason);
    await client.query("UPDATE copies SET status = $2, note = coalesce($3, note) WHERE id = $1", [id, status, note ?? null]);
    return done();
  });
}

export async function sendCopyToService(id: number, note: string): Promise<Result> {
  const reason = cleanText(note);
  if (!reason) return fail("Напишите, что нужно проверить", "note");
  if (textLength(reason) > MAX_NOTE) return fail(`Комментарий длиннее ${MAX_NOTE} символов, сократите его`, "note");
  return changeStatus(
    id,
    (state) => {
      if (state === "service") return "Экземпляр уже на проверке";
      if (state === "available") return null;
      return "Экземпляр списан или утерян. Сначала верните его в фонд";
    },
    "service",
    reason,
  );
}

export async function restoreCopy(id: number): Promise<Result> {
  return changeStatus(id, (state) => (state === "available" ? "Экземпляр уже на полке" : null), "ready", "");
}

export async function retireCopy(id: number): Promise<Result> {
  return changeStatus(id, (state) => (state === "retired" ? "Экземпляр уже списан" : null), "retired");
}
