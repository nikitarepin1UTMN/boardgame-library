import { Client } from "pg";

// Общий для миграций и демо-данных, чтобы они не шли одновременно
const LOCK_ID = 7_140_719;

/** Для пулера Neon блокировка должна жить в пределах транзакции, поэтому без сессионной */
export async function lockedTransaction<T>(client: Client, run: () => Promise<T>): Promise<T> {
  await client.query("BEGIN");
  try {
    await client.query("SELECT pg_advisory_xact_lock($1)", [LOCK_ID]);
    const result = await run();
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  }
}

export async function runScript(main: (client: Client) => Promise<void>): Promise<void> {
  try {
    const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
    if (!connectionString) throw new Error("Не задана переменная DATABASE_URL");
    const client = new Client({ connectionString });
    await client.connect();
    try {
      await main(client);
    } finally {
      await client.end();
    }
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }
}
