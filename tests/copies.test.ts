import { beforeEach, describe, expect, it } from "vitest";
import { createCopy, listCopies, restoreCopy, retireCopy, sendCopyToService } from "@/lib/copies";
import { issueLoan } from "@/lib/loans";
import { addCopy, addGame, addLoan, addMember, clearDatabase, copyRow, data, refusal } from "./helpers";

beforeEach(clearDatabase);

const actions = {
  service: (id: number) => sendCopyToService(id, "Проверить карты"),
  restore: restoreCopy,
  retire: retireCopy,
};

describe("переходы экземпляра", () => {
  it.each<[from: string, action: keyof typeof actions, to: string | null]>([
    ["ready", "service", "service"],
    ["ready", "restore", null],
    ["ready", "retire", "retired"],
    ["service", "service", null],
    ["service", "restore", "ready"],
    ["service", "retire", "retired"],
    ["lost", "service", null],
    ["lost", "restore", "ready"],
    ["lost", "retire", "retired"],
    ["retired", "service", null],
    ["retired", "restore", "ready"],
    ["retired", "retire", null],
  ])("%s, действие %s: %s", async (from, action, to) => {
    const id = await addCopy(undefined, from);
    const result = await actions[action](id);
    expect(result.ok).toBe(to !== null);
    expect((await copyRow(id)).status).toBe(to ?? from);
  });

  it.each([5, -1])("на руках (до срока %i) ничего нельзя", async (daysLeft) => {
    const { copyId } = await addLoan({ daysLeft });
    for (const action of Object.values(actions)) {
      expect(refusal(await action(copyId)).error).toContain("на руках");
    }
    expect((await copyRow(copyId)).status).toBe("ready");
  });

  it("причина проверки обязательна, сохраняется и стирается при возвращении в фонд", async () => {
    const id = await addCopy();
    expect(refusal(await sendCopyToService(id, " ")).field).toBe("note");
    data(await sendCopyToService(id, " Порван мешок "));
    expect((await copyRow(id)).note).toBe("Порван мешок");
    data(await restoreCopy(id));
    expect((await copyRow(id)).note).toBe("");
  });

  it("неизвестный экземпляр", async () => {
    for (const id of [999, -1, 3_000_000_000]) {
      for (const action of Object.values(actions)) expect((await action(id)).ok).toBe(false);
    }
  });

  it("выдача и списание одновременно: проходит что-то одно", async () => {
    for (let round = 0; round < 10; round += 1) {
      const copyId = await addCopy();
      const memberId = await addMember();
      const results = await Promise.all([issueLoan({ copyId, memberId, days: 7 }), retireCopy(copyId)]);
      expect(results.filter((r) => r.ok)).toHaveLength(1);
    }
  });
});

describe("список и добавление", () => {
  it("состояние вычисляется по таблице PRD", async () => {
    const gameId = await addGame();
    const ids: Record<string, number> = {
      available: await addCopy(gameId),
      service: await addCopy(gameId, "service"),
      lost: await addCopy(gameId, "lost"),
      retired: await addCopy(gameId, "retired"),
      loaned: (await addLoan({ copyId: await addCopy(gameId), daysLeft: 0 })).copyId,
      overdue: (await addLoan({ copyId: await addCopy(gameId), daysLeft: -1 })).copyId,
    };
    const copies = await listCopies({ gameId });
    expect(Object.fromEntries(copies.map((c) => [c.state, c.id]))).toEqual(ids);
    expect((await listCopies({ state: "overdue" })).map((c) => c.id)).toEqual([ids.overdue]);
    expect(copies.find((c) => c.state === "loaned")?.memberName).toBeTruthy();
    expect(copies.find((c) => c.state === "available")).toMatchObject({ loanId: null, memberName: null, dueOn: null });
  });

  it("номер обязателен, не длиннее 20 символов и не повторяется без учёта регистра", async () => {
    const gameId = await addGame();
    data(await createCopy({ gameId, inventoryNo: " НИ-001 " }));
    for (const inventoryNo of ["", "   ", "\0", "Я".repeat(21), "ни-001"]) {
      expect(refusal(await createCopy({ gameId, inventoryNo })).field).toBe("inventoryNo");
    }
    expect(refusal(await createCopy({ gameId: 999, inventoryNo: "НИ-002" })).field).toBe("gameId");
  });
});
