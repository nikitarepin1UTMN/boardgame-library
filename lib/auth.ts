import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSession, samePassword, SESSION_SECONDS, verifySession } from "./session";

const COOKIE = "club_session";

async function startSession(): Promise<void> {
  const token = createSession();
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function login(password: string): Promise<boolean> {
  const expected = process.env.STAFF_PASSWORD;
  if (!expected) throw new Error("Не задана переменная STAFF_PASSWORD");
  if (typeof password !== "string" || !samePassword(password, expected)) return false;
  await startSession();
  return true;
}

export async function logout(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function isStaff(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token !== undefined && verifySession(token);
}

export async function requireStaff(): Promise<void> {
  if (!(await isStaff())) redirect("/login");
}

export function isDemo(): boolean {
  return process.env.DEMO_MODE === "1";
}

export async function loginDemo(): Promise<boolean> {
  if (!isDemo()) return false;
  await startSession();
  return true;
}
