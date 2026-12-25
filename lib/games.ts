import "server-only";
import type { PoolClient } from "pg";
import { query, transaction, uniqueViolation } from "./db";
import { cleanText, done, fail, isId, isIntBetween, searchPattern, textLength } from "./input";
import { COPIES_WITH_LOAN, COPY_STATE, RU } from "./sql";
import {
  CATEGORY_LABELS,
  type GameDetails,
  type GameInput,
  type GamePart,
  type GameSummary,
  type PublicCopy,
  type Result,
} from "./types";

const MAX_DESCRIPTION = 2000;
const MAX_PARTS = 50;

const SUMMARY_FIELDS = `g.id, g.title, g.category,
         g.players_min AS "playersMin", g.players_max AS "playersMax",
         g.minutes, g.age_min AS "ageMin",
         s.total AS "copiesTotal", s.available AS "copiesAvailable",
         CASE WHEN s.available = 0 THEN s.next_due END AS "nextDueOn"`;

const SUMMARY_FROM = `games g
  CROSS JOIN LATERAL (
    SELECT count(*) FILTER (WHERE x.state NOT IN ('retired', 'lost'))::int AS total,
           count(*) FILTER (WHERE x.state = 'available')::int AS available,
           min(x.due_on) FILTER (WHERE x.state = 'loaned') AS next_due
    FROM (SELECT ${COPY_STATE} AS state, l.due_on FROM ${COPIES_WITH_LOAN} WHERE c.game_id = g.id) x
  ) s`;

export async function listGames(
  f: { q?: string; players?: number; available?: boolean; category?: string } = {},
): Promise<GameSummary[]> {
  return query<GameSummary>(
    `SELECT ${SUMMARY_FIELDS} FROM ${SUMMARY_FROM}
     WHERE ($1::text IS NULL OR g.title ${RU} ILIKE $1)
       AND ($2::int IS NULL OR $2 BETWEEN g.players_min AND g.players_max)
       AND ($3::text IS NULL OR g.category = $3)
       AND (NOT $4::boolean OR s.available > 0)
     ORDER BY g.title ${RU}, g.id`,
    [
      searchPattern(f.q),
      isId(f.players) ? f.players : null,
      cleanText(f.category) || null,
      f.available === true,
    ],
  );
}

export async function getGame(id: number): Promise<GameDetails | null> {
  if (!isId(id)) return null;
  const [game] = await query<GameSummary & { description: string }>(
    `SELECT ${SUMMARY_FIELDS}, g.description FROM ${SUMMARY_FROM} WHERE g.id = $1`,
    [id],
  );
  if (!game) return null;
  const [parts, copies] = await Promise.all([
    query<GamePart>("SELECT name, quantity FROM game_parts WHERE game_id = $1 ORDER BY position, id", [id]),
    // Списанные и утерянные не показываем, чтобы список сходился с copiesTotal
    query<PublicCopy>(
      `SELECT c.id, c.inventory_no AS "inventoryNo", ${COPY_STATE} AS state, l.due_on AS "dueOn"
       FROM ${COPIES_WITH_LOAN}
       WHERE c.game_id = $1 AND c.status NOT IN ('retired', 'lost')
       ORDER BY c.inventory_no ${RU}`,
      [id],
    ),
  ]);
  return { ...game, parts, copies };
}

function parseGame(input: GameInput): Result<GameInput> {
  const title = cleanText(input.title);
  if (!title) return fail("Укажите название игры", "title");
  if (textLength(title) > 120) return fail("Название длиннее 120 символов, сократите его", "title");
  if (!Object.hasOwn(CATEGORY_LABELS, String(input.category))) return fail("Выберите категорию из списка", "category");
  const description = cleanText(input.description);
  if (textLength(description) > MAX_DESCRIPTION) {
    return fail(`Описание длиннее ${MAX_DESCRIPTION} символов, сократите его`, "description");
  }
  const { playersMin, playersMax, minutes, ageMin } = input;
  if (!isIntBetween(playersMin, 1, 99)) return fail("Укажите число игроков от 1 до 99", "playersMin");
  if (!isIntBetween(playersMax, 1, 99)) return fail("Укажите число игроков от 1 до 99", "playersMax");
  if (playersMin > playersMax) return fail("Наибольшее число игроков меньше наименьшего, исправьте одно из них", "playersMax");
  if (!isIntBetween(minutes, 1, 1440)) return fail("Укажите длительность партии от 1 до 1440 минут", "minutes");
  if (!isIntBetween(ageMin, 0, 99)) return fail("Укажите возраст от 0 до 99 лет", "ageMin");

  const parts: GamePart[] = [];
  for (const part of Array.isArray(input.parts) ? input.parts : []) {
    const name = cleanText(part?.name);
    if (!name) return fail("Укажите название каждой детали или уберите пустую строку", "parts");
    if (textLength(name) > 80) return fail(`Название детали длиннее 80 символов, сократите его: ${name.slice(0, 40)}…`, "parts");
    if (!isIntBetween(part.quantity, 1, 9999)) return fail(`Укажите количество от 1 до 9999: ${name}`, "parts");
    parts.push({ name, quantity: part.quantity });
  }
  if (parts.length > MAX_PARTS) return fail(`В комплекте больше ${MAX_PARTS} строк, объедините мелкие детали`, "parts");
  return {
    ok: true,
    data: { title, category: input.category, description, playersMin, playersMax, minutes, ageMin, parts },
  };
}

function gameValues(g: GameInput) {
  return [g.title, g.category, g.description, g.playersMin, g.playersMax, g.minutes, g.ageMin];
}

async function insertParts(client: PoolClient, gameId: number, parts: GamePart[]) {
  await client.query(
    `INSERT INTO game_parts (game_id, name, quantity, position)
     SELECT $1, p.name, p.quantity, p.position
     FROM unnest($2::text[], $3::int[]) WITH ORDINALITY AS p (name, quantity, position)`,
    [gameId, parts.map((p) => p.name), parts.map((p) => p.quantity)],
  );
}

function titleTaken(error: unknown) {
  if (uniqueViolation(error) !== "games_title_unique") throw error;
  return fail("Игра с таким названием уже есть. Добавьте экземпляр к ней или измените название", "title");
}

export async function createGame(input: GameInput): Promise<Result<{ id: number }>> {
  const parsed = parseGame(input);
  if (!parsed.ok) return parsed;
  try {
    return await transaction(async (client) => {
      const { rows } = await client.query<{ id: number }>(
        `INSERT INTO games (title, category, description, players_min, players_max, minutes, age_min)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        gameValues(parsed.data),
      );
      await insertParts(client, rows[0].id, parsed.data.parts);
      return { ok: true, data: { id: rows[0].id } };
    });
  } catch (error) {
    return titleTaken(error);
  }
}

export async function updateGame(id: number, input: GameInput): Promise<Result> {
  if (!isId(id)) return fail("Игра не найдена. Обновите страницу");
  const parsed = parseGame(input);
  if (!parsed.ok) return parsed;
  try {
    return await transaction(async (client) => {
      const { rowCount } = await client.query(
        `UPDATE games SET title = $1, category = $2, description = $3, players_min = $4,
                players_max = $5, minutes = $6, age_min = $7 WHERE id = $8`,
        [...gameValues(parsed.data), id],
      );
      if (!rowCount) return fail("Игра не найдена. Обновите страницу");
      await client.query("DELETE FROM game_parts WHERE game_id = $1", [id]);
      await insertParts(client, id, parsed.data.parts);
      return done();
    });
  } catch (error) {
    return titleTaken(error);
  }
}
