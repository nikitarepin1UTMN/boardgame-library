import "server-only";
import { Pool, types, type PoolClient, type QueryResultRow } from "pg";

const DATE_OID = 1082;
const TIMESTAMPTZ_OID = 1184;
const parseTimestamp = types.getTypeParser(TIMESTAMPTZ_OID);

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Не задана переменная DATABASE_URL");
  const pool = new Pool({
    connectionString,
    max: process.env.VERCEL ? 3 : 10,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    types: {
      getTypeParser(oid: number, format?: "text" | "binary") {
        if (oid === DATE_OID) return (value: string) => value;
        if (oid === TIMESTAMPTZ_OID) return (value: string) => (parseTimestamp(value) as Date).toISOString();
        return types.getTypeParser(oid, format as "text");
      },
    } as typeof types,
  });
  // Без обработчика обрыв простаивающего соединения завершает процесс
  pool.on("error", (error) => console.error("Соединение с базой прервалось", error));
  return pool;
}

// В dev модуль перезагружается, а пул должен остаться один
const shared = globalThis as typeof globalThis & { clubPool?: Pool };

export function getPool(): Pool {
  return (shared.clubPool ??= createPool());
}

export async function query<T extends QueryResultRow>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await getPool().query<T>(sql, params)).rows;
}

export async function transaction<T>(run: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  let broken: Error | undefined;
  try {
    await client.query("BEGIN");
    const result = await run(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch((rollbackError: Error) => {
      broken = rollbackError;
    });
    throw error;
  } finally {
    client.release(broken);
  }
}

/** Имя нарушенного ограничения уникальности или null для любой другой ошибки */
export function uniqueViolation(error: unknown): string | null {
  const { code, constraint } = (error ?? {}) as { code?: string; constraint?: string };
  return code === "23505" ? (constraint ?? "") : null;
}
