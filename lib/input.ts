import type { Result } from "./types";

const MAX_INT4 = 2_147_483_647;

export function fail(error: string, field?: string): { ok: false; error: string; field?: string } {
  return field ? { ok: false, error, field } : { ok: false, error };
}

export function done(): Result {
  return { ok: true, data: undefined };
}

export function isId(value: unknown): value is number {
  return isIntBetween(value, 1, MAX_INT4);
}

export function isIntBetween(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

/**
 * PostgreSQL не принимает нулевой байт в тексте. Форма присылает перенос строки как \r\n,
 * а maxLength в браузере считает его одним символом
 */
export function cleanText(value: unknown): string {
  return typeof value === "string" ? value.replaceAll("\0", "").replaceAll("\r\n", "\n").trim() : "";
}

/** Длина в символах, как её считает PostgreSQL */
export function textLength(value: string): number {
  return [...value].length;
}

/** Шаблон ILIKE, в котором % и _ ищутся буквально; null, если искать нечего */
export function searchPattern(q: unknown): string | null {
  const text = cleanText(q).slice(0, 200);
  return text ? `%${text.replace(/[\\%_]/g, "\\$&")}%` : null;
}
