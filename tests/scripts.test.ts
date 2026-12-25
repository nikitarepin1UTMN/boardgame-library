import { beforeAll, describe, expect, it } from "vitest";
import { listCopies } from "@/lib/copies";
import { query } from "@/lib/db";
import { listGames } from "@/lib/games";
import { getDeskStats, listLoanHistory } from "@/lib/loans";
import { listMembers } from "@/lib/members";
import { CATEGORY_LABELS, CLUB_TIME_ZONE, RENEWAL_DAYS } from "@/lib/types";
import { clearDatabase } from "./helpers";
import { runScript } from "./scripts";

const count = async (table: string) =>
  (await query<{ n: number }>(`SELECT count(*)::int AS n FROM ${table}`))[0].n;

beforeAll(clearDatabase);

describe("миграции", () => {
  it("повторный и одновременный запуск безопасен", async () => {
    const before = await count("schema_migrations");
    expect(await runScript("migrate")).toContain("Новых миграций нет");
    await Promise.all([runScript("migrate"), runScript("migrate")]);
    expect(await count("schema_migrations")).toBe(before);
  });

  it("на пустой базе два запуска сразу применяют каждую миграцию один раз", async () => {
    await query("DROP SCHEMA public CASCADE");
    await query("CREATE SCHEMA public");
    const output = (await Promise.all([runScript("migrate"), runScript("migrate")])).join("");
    expect(output.match(/001_init\.sql/g)).toHaveLength(1);
  });
});

describe("демо-данные", () => {
  it("без DEMO_MODE=1 не добавляются", async () => {
    expect(await runScript("seed")).toContain("DEMO_MODE");
    expect(await count("games")).toBe(0);
  });

  it("добавляются один раз даже при одновременном запуске", async () => {
    const outputs = await Promise.all([runScript("seed", { DEMO_MODE: "1" }), runScript("seed", { DEMO_MODE: "1" })]);
    expect(outputs.filter((o) => o.includes("Добавлены"))).toHaveLength(1);
    expect(await runScript("seed", { DEMO_MODE: "1" })).toContain("уже есть записи");
    expect(await count("games")).toBe(14);
    expect(await count("copies")).toBe(21);
    expect(await count("members")).toBe(10);
  });

  it("показывают все состояния из задания", async () => {
    expect(await getDeskStats()).toMatchObject({ onLoan: 8, overdue: 3, inService: 2 });
    expect(await listCopies({ state: "lost" })).toHaveLength(1);
    expect((await listCopies({ state: "service" })).every((c) => c.note)).toBe(true);
    const members = await listMembers();
    expect(members.filter((m) => m.blocked)).toHaveLength(1);
    expect(members.filter((m) => m.openLoans === 3)).toHaveLength(1);
    const { loans } = await listLoanHistory();
    expect(loans.filter((l) => !l.returnedAt && l.renewals)).toHaveLength(1);
    expect(new Set(loans.filter((l) => l.returnedAt).map((l) => l.outcome)).size).toBe(3);
    expect(new Set((await listGames()).map((g) => g.category)).size).toBe(Object.keys(CATEGORY_LABELS).length);
  });

  it("не противоречат правилам клуба", async () => {
    const day = (column: string) => `(${column} AT TIME ZONE '${CLUB_TIME_ZONE}')::date`;
    const broken = await query(
      `SELECT l.id FROM loans l JOIN copies c ON c.id = l.copy_id
       WHERE l.issued_at > now() OR l.returned_at > now() OR l.returned_at < l.issued_at
          OR l.due_on - ${day("l.issued_at")} - l.renewals * ${RENEWAL_DAYS} NOT IN (7, 14)
          OR (l.returned_at IS NULL AND c.status <> 'ready')
          -- коробка была у двоих сразу
          OR EXISTS (SELECT 1 FROM loans o WHERE o.copy_id = l.copy_id AND o.id <> l.id
                     AND o.issued_at <= l.issued_at AND coalesce(o.returned_at, 'infinity') > l.issued_at)
          -- в день выдачи у участника была просрочка
          OR EXISTS (SELECT 1 FROM loans o WHERE o.member_id = l.member_id AND o.id <> l.id
                     AND o.issued_at <= l.issued_at AND coalesce(o.returned_at, 'infinity') > l.issued_at
                     AND o.due_on < ${day("l.issued_at")})
          -- или уже три игры
          OR (SELECT count(*) FROM loans o WHERE o.member_id = l.member_id AND o.id <> l.id
              AND o.issued_at <= l.issued_at AND coalesce(o.returned_at, 'infinity') > l.issued_at) >= 3`,
    );
    expect(broken).toEqual([]);
  });
});
