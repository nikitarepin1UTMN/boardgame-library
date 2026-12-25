import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { lockedTransaction, runScript } from "./connect";

const DIR = path.join(__dirname, "..", "db", "migrations");

void runScript(async (client) => {
  await lockedTransaction(client, () =>
    client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      name        text PRIMARY KEY,
      applied_at  timestamptz NOT NULL DEFAULT now()
    )`),
  );

  const files = (await readdir(DIR)).filter((name) => name.endsWith(".sql")).sort();
  let applied = 0;
  for (const name of files) {
    const sql = await readFile(path.join(DIR, name), "utf8");
    await lockedTransaction(client, async () => {
      const done = await client.query("SELECT 1 FROM schema_migrations WHERE name = $1", [name]);
      if (done.rowCount) return;
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [name]);
      console.log(`Применена миграция ${name}`);
      applied += 1;
    });
  }
  if (applied === 0) console.log("Новых миграций нет");
});
