import "server-only";
import { query, uniqueViolation } from "./db";
import { cleanText, done, fail, isId, searchPattern, textLength } from "./input";
import { LOAN_OVERDUE, RU } from "./sql";
import type { MemberInput, MemberSummary, Result } from "./types";

const NOT_FOUND = "Участник не найден. Обновите страницу";

const SUMMARY = `
  SELECT m.id, m.card_no AS "cardNo", m.name, m.contact, m.blocked,
         count(l.id)::int AS "openLoans",
         (count(*) FILTER (WHERE ${LOAN_OVERDUE}))::int AS "overdueLoans"
  FROM members m LEFT JOIN loans l ON l.member_id = m.id AND l.returned_at IS NULL`;

export async function listMembers(q?: string): Promise<MemberSummary[]> {
  return query<MemberSummary>(
    `${SUMMARY}
     WHERE $1::text IS NULL OR m.name ${RU} ILIKE $1 OR m.card_no ${RU} ILIKE $1 OR m.contact ${RU} ILIKE $1
     GROUP BY m.id ORDER BY m.name ${RU}, m.id`,
    [searchPattern(q)],
  );
}

export async function getMember(id: number): Promise<MemberSummary | null> {
  if (!isId(id)) return null;
  const [member] = await query<MemberSummary>(`${SUMMARY} WHERE m.id = $1 GROUP BY m.id`, [id]);
  return member ?? null;
}

function parseMember(input: MemberInput): Result<MemberInput> {
  const cardNo = cleanText(input.cardNo);
  if (!cardNo) return fail("Укажите номер билета", "cardNo");
  if (textLength(cardNo) > 20) return fail("Номер билета длиннее 20 символов, сократите его", "cardNo");
  const name = cleanText(input.name);
  if (!name) return fail("Укажите имя участника", "name");
  if (textLength(name) > 120) return fail("Имя длиннее 120 символов, сократите его", "name");
  const contact = cleanText(input.contact);
  if (textLength(contact) > 200) return fail("Контакт длиннее 200 символов, сократите его", "contact");
  return { ok: true, data: { cardNo, name, contact } };
}

function cardTaken(error: unknown) {
  if (uniqueViolation(error) !== "members_card_unique") throw error;
  return fail("Участник с таким номером билета уже есть. Укажите другой номер", "cardNo");
}

export async function createMember(input: MemberInput): Promise<Result<{ id: number }>> {
  const parsed = parseMember(input);
  if (!parsed.ok) return parsed;
  const { cardNo, name, contact } = parsed.data;
  try {
    const [member] = await query<{ id: number }>(
      "INSERT INTO members (card_no, name, contact) VALUES ($1, $2, $3) RETURNING id",
      [cardNo, name, contact],
    );
    return { ok: true, data: member };
  } catch (error) {
    return cardTaken(error);
  }
}

export async function updateMember(id: number, input: MemberInput): Promise<Result> {
  if (!isId(id)) return fail(NOT_FOUND);
  const parsed = parseMember(input);
  if (!parsed.ok) return parsed;
  const { cardNo, name, contact } = parsed.data;
  try {
    const updated = await query(
      "UPDATE members SET card_no = $2, name = $3, contact = $4 WHERE id = $1 RETURNING id",
      [id, cardNo, name, contact],
    );
    return updated.length ? done() : fail(NOT_FOUND);
  } catch (error) {
    return cardTaken(error);
  }
}

export async function setMemberBlocked(id: number, blocked: boolean): Promise<Result> {
  if (!isId(id)) return fail(NOT_FOUND);
  const updated = await query("UPDATE members SET blocked = $2 WHERE id = $1 RETURNING id", [id, blocked === true]);
  return updated.length ? done() : fail(NOT_FOUND);
}
