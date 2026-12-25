import { afterAll } from "vitest";
import { getPool, query } from "@/lib/db";
import { TODAY } from "@/lib/sql";
import type { GameInput, Result } from "@/lib/types";

afterAll(() => getPool().end());

export async function clearDatabase() {
  await query("TRUNCATE loans, copies, game_parts, games, members RESTART IDENTITY");
}

let counter = 0;
const next = () => (counter += 1);

export function gameInput(change: Partial<GameInput> = {}): GameInput {
  return {
    title: `Игра ${next()}`,
    category: "family",
    description: "",
    playersMin: 2,
    playersMax: 4,
    minutes: 30,
    ageMin: 8,
    parts: [{ name: "Карты", quantity: 10 }],
    ...change,
  };
}

export async function addGame(title = `Игра ${next()}`): Promise<number> {
  const [row] = await query<{ id: number }>(
    `INSERT INTO games (title, category, players_min, players_max, minutes, age_min)
     VALUES ($1, 'family', 2, 4, 30, 8) RETURNING id`,
    [title],
  );
  return row.id;
}

export async function addCopy(gameId?: number, status = "ready"): Promise<number> {
  const [row] = await query<{ id: number }>(
    "INSERT INTO copies (game_id, inventory_no, status) VALUES ($1, $2, $3) RETURNING id",
    [gameId ?? (await addGame()), `Т-${next()}`, status],
  );
  return row.id;
}

export async function addMember(blocked = false): Promise<number> {
  const [row] = await query<{ id: number }>(
    "INSERT INTO members (card_no, name, contact, blocked) VALUES ($1, $2, '@secret_contact', $3) RETURNING id",
    [`Б-${next()}`, `Участник ${next()}`, blocked],
  );
  return row.id;
}

/** Открытая выдача, у которой до срока daysLeft дней */
export async function addLoan(o: { copyId?: number; memberId?: number; daysLeft?: number } = {}) {
  const copyId = o.copyId ?? (await addCopy());
  const memberId = o.memberId ?? (await addMember());
  const [row] = await query<{ id: number }>(
    `INSERT INTO loans (copy_id, member_id, issued_at, due_on)
     VALUES ($1, $2, now() - interval '30 days', ${TODAY} + $3::int) RETURNING id`,
    [copyId, memberId, o.daysLeft ?? 5],
  );
  return { loanId: row.id, copyId, memberId };
}

export async function clubDate(offset = 0): Promise<string> {
  const [row] = await query<{ day: string }>(`SELECT ${TODAY} + $1::int AS day`, [offset]);
  return row.day;
}

export async function copyRow(id: number) {
  const [row] = await query<{ status: string; note: string }>("SELECT status, note FROM copies WHERE id = $1", [id]);
  return row;
}

export function data<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(`Неожиданный отказ: ${result.error}`);
  return result.data;
}

export function refusal(result: Result<unknown>): { error: string; field?: string } {
  if (result.ok) throw new Error("Ожидался отказ");
  return result;
}
