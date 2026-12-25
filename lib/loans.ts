import "server-only";
import { lockCopy } from "./copies";
import { query, transaction } from "./db";
import { cleanText, done, fail, isId, isIntBetween, searchPattern, textLength } from "./input";
import { COPIES_WITH_LOAN, COPY_STATE, LOAN_CAN_RENEW, LOAN_OVERDUE, RU, TODAY } from "./sql";
import {
  CLUB_TIME_ZONE,
  LOAN_TERMS,
  MAX_OPEN_LOANS,
  MAX_RENEWALS,
  OUTCOME_LABELS,
  RENEWAL_DAYS,
  type CopyState,
  type DeskStats,
  type GamePart,
  type Loan,
  type Outcome,
  type Result,
} from "./types";

const PAGE_SIZE = 50;
const MAX_PAGE = 1_000_000;
const MAX_NOTE = 1000;
const LOAN_NOT_FOUND = "Выдача не найдена. Обновите страницу";

// У закрытой выдачи daysLeft считается на день возврата
const LOAN = `
  SELECT l.id, l.copy_id AS "copyId", c.inventory_no AS "inventoryNo",
         g.id AS "gameId", g.title AS "gameTitle",
         m.id AS "memberId", m.name AS "memberName", m.card_no AS "memberCardNo",
         l.issued_at AS "issuedAt", l.due_on AS "dueOn", l.renewals,
         l.returned_at AS "returnedAt", l.outcome, l.return_note AS "returnNote",
         ${LOAN_OVERDUE} AS overdue,
         l.due_on - coalesce((l.returned_at AT TIME ZONE '${CLUB_TIME_ZONE}')::date, ${TODAY}) AS "daysLeft",
         ${LOAN_CAN_RENEW} AS "canRenew"
  FROM loans l
  JOIN copies c ON c.id = l.copy_id
  JOIN games g ON g.id = c.game_id
  JOIN members m ON m.id = l.member_id`;

export async function listOpenLoans(f: { memberId?: number } = {}): Promise<Loan[]> {
  if (f.memberId !== undefined && !isId(f.memberId)) return [];
  return query<Loan>(
    `${LOAN} WHERE l.returned_at IS NULL AND ($1::int IS NULL OR l.member_id = $1) ORDER BY l.due_on, l.id`,
    [f.memberId ?? null],
  );
}

export async function listLoanHistory(
  f: { memberId?: number; copyId?: number; q?: string; page?: number } = {},
): Promise<{ loans: Loan[]; hasMore: boolean }> {
  if ((f.memberId !== undefined && !isId(f.memberId)) || (f.copyId !== undefined && !isId(f.copyId))) {
    return { loans: [], hasMore: false };
  }
  const page = isIntBetween(f.page, 1, MAX_PAGE) ? f.page : 1;
  const rows = await query<Loan>(
    `${LOAN}
     WHERE ($1::int IS NULL OR l.member_id = $1)
       AND ($2::int IS NULL OR l.copy_id = $2)
       AND ($3::text IS NULL OR g.title ${RU} ILIKE $3 OR c.inventory_no ${RU} ILIKE $3
            OR m.name ${RU} ILIKE $3 OR m.card_no ${RU} ILIKE $3)
     ORDER BY l.issued_at DESC, l.id DESC
     LIMIT ${PAGE_SIZE + 1} OFFSET $4`,
    [f.memberId ?? null, f.copyId ?? null, searchPattern(f.q), (page - 1) * PAGE_SIZE],
  );
  return { loans: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE };
}

export async function getLoan(id: number): Promise<(Loan & { parts: GamePart[] }) | null> {
  if (!isId(id)) return null;
  const [loan] = await query<Loan>(`${LOAN} WHERE l.id = $1`, [id]);
  if (!loan) return null;
  const parts = await query<GamePart>(
    "SELECT name, quantity FROM game_parts WHERE game_id = $1 ORDER BY position, id",
    [loan.gameId],
  );
  return { ...loan, parts };
}

/** «На руках» включает просроченные */
export async function getDeskStats(): Promise<DeskStats> {
  const [stats] = await query<DeskStats>(
    `SELECT count(*) FILTER (WHERE state IN ('loaned', 'overdue'))::int AS "onLoan",
            count(*) FILTER (WHERE state = 'overdue')::int AS overdue,
            count(*) FILTER (WHERE state = 'service')::int AS "inService",
            count(*) FILTER (WHERE state = 'available')::int AS available
     FROM (SELECT ${COPY_STATE} AS state FROM ${COPIES_WITH_LOAN}) x`,
  );
  return stats;
}

const COPY_REFUSALS: Record<Exclude<CopyState, "available">, string> = {
  retired: "Этот экземпляр списан. Выберите другой",
  lost: "Этот экземпляр утерян. Выберите другой",
  service: "Этот экземпляр на проверке. Выберите другой или сначала верните его в фонд",
  overdue: "Этот экземпляр уже на руках. Выберите другой",
  loaned: "Этот экземпляр уже на руках. Выберите другой",
};

export async function issueLoan(input: {
  copyId: number;
  memberId: number;
  days: number;
}): Promise<Result<{ loanId: number; dueOn: string }>> {
  const { copyId, memberId, days } = input;
  if (!isId(memberId)) return fail("Выберите участника", "memberId");
  if (!isId(copyId)) return fail("Выберите экземпляр", "copyId");
  if (!LOAN_TERMS.some((term) => term === days)) {
    return fail(`Выберите срок: ${LOAN_TERMS.join(" или ")} дней`, "days");
  }
  return transaction(async (client) => {
    const member = await client.query<{ blocked: boolean }>(
      "SELECT blocked FROM members WHERE id = $1 FOR UPDATE",
      [memberId],
    );
    const copyState = await lockCopy(client, copyId);

    if (!member.rowCount) return fail("Участник не найден. Выберите другого", "memberId");
    if (member.rows[0].blocked) {
      return fail("Участнику закрыта выдача. Откройте её на странице участника, чтобы выдать игру", "memberId");
    }
    const { rows } = await client.query<{ open: number; overdue: number }>(
      `SELECT count(*)::int AS open, (count(*) FILTER (WHERE ${LOAN_OVERDUE}))::int AS overdue
       FROM loans l WHERE l.member_id = $1 AND l.returned_at IS NULL`,
      [memberId],
    );
    if (rows[0].overdue > 0) return fail("У участника есть просроченная игра. Сначала примите её возврат", "memberId");
    if (rows[0].open >= MAX_OPEN_LOANS) {
      return fail(`У участника уже ${MAX_OPEN_LOANS} игры на руках, это предел. Сначала примите возврат одной из них`, "memberId");
    }
    if (!copyState) return fail("Экземпляр не найден. Выберите другой", "copyId");
    if (copyState !== "available") return fail(COPY_REFUSALS[copyState], "copyId");

    const loan = await client.query<{ loanId: number; dueOn: string }>(
      `INSERT INTO loans (copy_id, member_id, due_on) VALUES ($1, $2, ${TODAY} + $3::int)
       RETURNING id AS "loanId", due_on AS "dueOn"`,
      [copyId, memberId, days],
    );
    return { ok: true, data: loan.rows[0] };
  });
}

export async function returnLoan(input: { loanId: number; outcome: Outcome; note: string }): Promise<Result> {
  const { loanId, outcome } = input;
  if (!isId(loanId)) return fail(LOAN_NOT_FOUND);
  if (!Object.hasOwn(OUTCOME_LABELS, String(outcome))) return fail("Выберите итог возврата", "outcome");
  const note = cleanText(input.note);
  if (outcome === "incomplete" && !note) return fail("Напишите, чего не хватает или что повреждено", "note");
  if (outcome === "lost" && !note) return fail("Напишите, что случилось с игрой", "note");
  if (textLength(note) > MAX_NOTE) return fail(`Комментарий длиннее ${MAX_NOTE} символов, сократите его`, "note");

  return transaction(async (client) => {
    const { rows } = await client.query<{ copyId: number; returned: boolean }>(
      `SELECT copy_id AS "copyId", returned_at IS NOT NULL AS returned FROM loans WHERE id = $1 FOR UPDATE`,
      [loanId],
    );
    if (!rows[0]) return fail(LOAN_NOT_FOUND);
    if (rows[0].returned) return fail("Возврат этой игры уже принят");
    await client.query("SELECT 1 FROM copies WHERE id = $1 FOR UPDATE", [rows[0].copyId]);
    await client.query("UPDATE loans SET returned_at = now(), outcome = $2, return_note = $3 WHERE id = $1", [
      loanId,
      outcome,
      note,
    ]);
    if (outcome !== "complete") {
      await client.query("UPDATE copies SET status = $2, note = $3 WHERE id = $1", [
        rows[0].copyId,
        outcome === "lost" ? "lost" : "service",
        note,
      ]);
    }
    return done();
  });
}

export async function renewLoan(loanId: number): Promise<Result<{ dueOn: string }>> {
  if (!isId(loanId)) return fail(LOAN_NOT_FOUND);
  return transaction(async (client) => {
    const locked = await client.query<{ copyId: number }>(
      `SELECT copy_id AS "copyId" FROM loans WHERE id = $1 FOR UPDATE`,
      [loanId],
    );
    if (!locked.rowCount) return fail(LOAN_NOT_FOUND);
    await client.query("SELECT 1 FROM copies WHERE id = $1 FOR UPDATE", [locked.rows[0].copyId]);
    const { rows } = await client.query<{
      returned: boolean;
      overdue: boolean;
      renewals: number;
      blocked: boolean;
      canRenew: boolean;
    }>(
      `SELECT l.returned_at IS NOT NULL AS returned, ${LOAN_OVERDUE} AS overdue, l.renewals, m.blocked,
              ${LOAN_CAN_RENEW} AS "canRenew"
       FROM loans l JOIN members m ON m.id = l.member_id WHERE l.id = $1`,
      [loanId],
    );
    const loan = rows[0];
    if (!loan.canRenew) {
      if (loan.returned) return fail("Игру уже вернули, продлевать нечего");
      if (loan.overdue) return fail("Срок уже прошёл, продлить нельзя. Примите возврат");
      if (loan.renewals >= MAX_RENEWALS) return fail("Эту выдачу уже продлевали. Второй раз продлить нельзя");
      return fail("Участнику закрыта выдача, продлить нельзя. Примите возврат в срок");
    }
    const updated = await client.query<{ dueOn: string }>(
      `UPDATE loans SET due_on = due_on + $2::int, renewals = renewals + 1 WHERE id = $1 RETURNING due_on AS "dueOn"`,
      [loanId, RENEWAL_DAYS],
    );
    return { ok: true, data: updated.rows[0] };
  });
}
