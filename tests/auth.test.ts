import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isStaff, login, loginDemo, logout, requireStaff } from "@/lib/auth";
import { createSession, SESSION_SECONDS, verifySession } from "@/lib/session";

const { jar, setCookie } = vi.hoisted(() => {
  const jar = new Map<string, string>();
  return { jar, setCookie: vi.fn((name: string, value: string) => void jar.set(name, value)) };
});

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: setCookie,
    delete: (name: string) => jar.delete(name),
  }),
}));

beforeEach(() => {
  jar.clear();
  setCookie.mockClear();
  vi.stubEnv("SESSION_SECRET", "s".repeat(32));
  vi.stubEnv("STAFF_PASSWORD", "верный пароль");
  vi.stubEnv("DEMO_MODE", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("подпись", () => {
  const now = Date.UTC(2026, 0, 1);
  const end = now + SESSION_SECONDS * 1000;

  it("кука действует ровно 12 часов", () => {
    const token = createSession(now);
    expect(SESSION_SECONDS).toBe(12 * 60 * 60);
    expect(verifySession(token, end - 1)).toBe(true);
    expect(verifySession(token, end)).toBe(false);
  });

  it("срок и подпись нельзя подменить", () => {
    const [expires, signature] = createSession(now).split(".");
    const flipped = (signature[0] === "A" ? "B" : "A") + signature.slice(1);
    for (const token of [`${Number(expires) + 1}.${signature}`, `${expires}.${flipped}`, `${expires}.`, expires, "", "."]) {
      expect(verifySession(token, now)).toBe(false);
    }
  });

  it("кука с другим секретом не подходит", () => {
    const token = createSession(now);
    vi.stubEnv("SESSION_SECRET", "x".repeat(32));
    expect(verifySession(token, now)).toBe(false);
  });
});

describe("вход", () => {
  it("по верному паролю ставит защищённую куку", async () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(await login("верный пароль")).toBe(true);
    expect(setCookie.mock.lastCall?.[2 as never]).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      maxAge: SESSION_SECONDS,
    });
    expect(await isStaff()).toBe(true);
    await expect(requireStaff()).resolves.toBeUndefined();
    await logout();
    expect(await isStaff()).toBe(false);
  });

  it("по неверному паролю не пускает", async () => {
    for (const password of ["", "верный", "верный пароль "]) expect(await login(password)).toBe(false);
    expect(setCookie).not.toHaveBeenCalled();
    await expect(requireStaff()).rejects.toMatchObject({ digest: expect.stringContaining("/login") });
  });

  it("без секрета или с коротким секретом падает явно", async () => {
    for (const secret of ["", "s".repeat(31)]) {
      vi.stubEnv("SESSION_SECRET", secret);
      await expect(login("верный пароль")).rejects.toThrow("SESSION_SECRET");
    }
    expect(setCookie).not.toHaveBeenCalled();
  });

  it("без STAFF_PASSWORD не пускает с пустым паролем", async () => {
    vi.stubEnv("STAFF_PASSWORD", "");
    await expect(login("")).rejects.toThrow("STAFF_PASSWORD");
  });

  it("демо-вход работает только в демо", async () => {
    expect(await loginDemo()).toBe(false);
    expect(await isStaff()).toBe(false);
    vi.stubEnv("DEMO_MODE", "1");
    expect(await loginDemo()).toBe(true);
    expect(await isStaff()).toBe(true);
  });
});
