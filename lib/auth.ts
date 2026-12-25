import "server-only";

export async function login(password: string): Promise<boolean> {
  throw new Error(`Не реализовано: login (${password.length})`);
}

export async function logout(): Promise<void> {
  throw new Error("Не реализовано: logout");
}

export async function isStaff(): Promise<boolean> {
  throw new Error("Не реализовано: isStaff");
}

export async function requireStaff(): Promise<void> {
  throw new Error("Не реализовано: requireStaff");
}

export function isDemo(): boolean {
  return process.env.DEMO_MODE === "1";
}

export async function loginDemo(): Promise<boolean> {
  throw new Error("Не реализовано: loginDemo");
}
