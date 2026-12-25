import { Client } from "pg";
import { runScript } from "./scripts";

export default async function setup() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Для тестов задайте DATABASE_URL с базой test");
  const client = new Client({ connectionString });
  await client.connect();
  try {
    const { rows } = await client.query("SELECT current_database() AS name");
    if (rows[0].name !== "test") {
      throw new Error(`Тесты стирают данные и работают только с базой test, а не ${rows[0].name}`);
    }
    await client.query("DROP SCHEMA public CASCADE");
    await client.query("CREATE SCHEMA public");
  } finally {
    await client.end();
  }
  await runScript("migrate");
}
