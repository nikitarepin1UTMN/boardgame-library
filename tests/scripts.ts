import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";

const root = path.join(__dirname, "..");

/** Запускает скрипт так же, как npm run, на той же базе, что и тесты */
export async function runScript(name: "migrate" | "seed", env: Record<string, string> = {}): Promise<string> {
  const { stdout } = await promisify(execFile)(
    process.execPath,
    ["--import", "tsx", path.join(root, "scripts", `${name}.ts`)],
    { cwd: root, env: { ...process.env, DEMO_MODE: "", DATABASE_URL_UNPOOLED: "", ...env } },
  );
  return stdout;
}
