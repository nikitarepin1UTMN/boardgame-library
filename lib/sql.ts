import { CLUB_TIME_ZONE, MAX_RENEWALS } from "./types";

// Общие выражения. Везде c = copies, l = loans, m = members.

export const TODAY = `(now() AT TIME ZONE '${CLUB_TIME_ZONE}')::date`;

export const LOAN_OVERDUE = `(l.returned_at IS NULL AND l.due_on < ${TODAY})`;

export const LOAN_CAN_RENEW =
  `(l.returned_at IS NULL AND l.due_on >= ${TODAY} AND l.renewals < ${MAX_RENEWALS} AND NOT m.blocked)`;

/** Экземпляр вместе с открытой выдачей, если она есть */
export const COPIES_WITH_LOAN = "copies c LEFT JOIN loans l ON l.copy_id = c.id AND l.returned_at IS NULL";

/** Порядок веток повторяет таблицу состояний в docs/PRD.md */
export const COPY_STATE = `CASE
  WHEN c.status <> 'ready' THEN c.status
  WHEN ${LOAN_OVERDUE} THEN 'overdue'
  WHEN l.id IS NOT NULL THEN 'loaned'
  ELSE 'available'
END`;

/** Русский порядок и регистр не зависят от настроек базы */
export const RU = 'COLLATE "ru-x-icu"';
