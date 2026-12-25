import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_SECONDS = 12 * 60 * 60;

function sign(payload: string): Buffer {
  const secret = process.env.SESSION_SECRET ?? "";
  if (secret.length < 32) throw new Error("SESSION_SECRET не задан или короче 32 символов");
  return createHmac("sha256", secret).update(payload).digest();
}

/** Время окончания входит в подпись, поэтому продлить куку на своей стороне нельзя */
export function createSession(now = Date.now()): string {
  const expires = String(now + SESSION_SECONDS * 1000);
  return `${expires}.${sign(expires).toString("base64url")}`;
}

export function verifySession(token: string, now = Date.now()): boolean {
  const [, expires, signature] = /^(\d{1,15})\.([\w-]{43})$/.exec(token) ?? [];
  if (!expires) return false;
  const given = Buffer.from(signature, "base64url");
  return timingSafeEqual(given, sign(expires)) && Number(expires) > now;
}

/** Хеши одной длины: время сравнения не зависит ни от совпавших символов, ни от длины пароля */
export function samePassword(given: string, expected: string): boolean {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(given), hash(expected));
}
