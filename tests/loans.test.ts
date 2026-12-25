import { beforeEach, describe, expect, it } from "vitest";
import { query } from "@/lib/db";
import { getDeskStats, getLoan, issueLoan, listLoanHistory, listOpenLoans, renewLoan, returnLoan } from "@/lib/loans";
import { setMemberBlocked } from "@/lib/members";
import type { Outcome } from "@/lib/types";
import { addCopy, addGame, addLoan, addMember, clearDatabase, clubDate, copyRow, data, refusal } from "./helpers";

beforeEach(clearDatabase);

describe("выдача", () => {
  it.each([7, 14])("на %i дней ставит срок от сегодняшнего дня клуба", async (days) => {
    const result = data(await issueLoan({ copyId: await addCopy(), memberId: await addMember(), days }));
    expect(result.dueOn).toBe(await clubDate(days));
    expect(await getLoan(result.loanId)).toMatchObject({ daysLeft: days, overdue: false, renewals: 0, canRenew: true });
  });

  it.each([0, 8, 21, -7, 7.5, NaN])("отклоняет срок %s", async (days) => {
    expect(refusal(await issueLoan({ copyId: await addCopy(), memberId: await addMember(), days })).field).toBe("days");
  });

  it("отклоняет неизвестных участника и экземпляр и номера вне диапазона", async () => {
    const copyId = await addCopy();
    const memberId = await addMember();
    for (const bad of [999, 0, -1, 1.5, 3_000_000_000]) {
      expect(refusal(await issueLoan({ copyId, memberId: bad, days: 7 })).field).toBe("memberId");
      expect(refusal(await issueLoan({ copyId: bad, memberId, days: 7 })).field).toBe("copyId");
    }
  });

  it("не выдаёт участнику с закрытой выдачей", async () => {
    const result = await issueLoan({ copyId: await addCopy(), memberId: await addMember(true), days: 7 });
    expect(refusal(result).error).toContain("закрыта выдача");
  });

  it("в день срока игра не просрочена, на следующий день просрочена", async () => {
    const onTime = await addLoan({ daysLeft: 0 });
    expect(await getLoan(onTime.loanId)).toMatchObject({ overdue: false, daysLeft: 0 });
    expect((await issueLoan({ copyId: await addCopy(), memberId: onTime.memberId, days: 7 })).ok).toBe(true);

    const late = await addLoan({ daysLeft: -1 });
    expect(await getLoan(late.loanId)).toMatchObject({ overdue: true, daysLeft: -1 });
    const result = await issueLoan({ copyId: await addCopy(), memberId: late.memberId, days: 7 });
    expect(refusal(result).error).toContain("просроченная");
  });

  it("третью игру выдаёт, четвёртую нет, после возврата снова выдаёт", async () => {
    const memberId = await addMember();
    const { loanId } = await addLoan({ memberId });
    await addLoan({ memberId });
    expect((await issueLoan({ copyId: await addCopy(), memberId, days: 7 })).ok).toBe(true);
    const fourth = await addCopy();
    expect(refusal(await issueLoan({ copyId: fourth, memberId, days: 7 })).error).toContain("3 игры");
    data(await returnLoan({ loanId, outcome: "complete", note: "" }));
    expect((await issueLoan({ copyId: fourth, memberId, days: 7 })).ok).toBe(true);
  });

  it.each([
    ["service", "на проверке"],
    ["lost", "утерян"],
    ["retired", "списан"],
  ])("не выдаёт экземпляр в состоянии %s", async (status, text) => {
    const result = await issueLoan({ copyId: await addCopy(undefined, status), memberId: await addMember(), days: 7 });
    expect(refusal(result)).toMatchObject({ field: "copyId", error: expect.stringContaining(text) });
  });

  it("не выдаёт экземпляр, который уже на руках", async () => {
    const { copyId } = await addLoan();
    expect(refusal(await issueLoan({ copyId, memberId: await addMember(), days: 7 })).error).toContain("на руках");
  });

  it("показывает первую причину по порядку правил", async () => {
    const copyId = await addCopy(undefined, "service");
    const memberId = await addMember(true);
    const loans = [await addLoan({ memberId, daysLeft: -1 }), await addLoan({ memberId }), await addLoan({ memberId })];
    const reason = async () => refusal(await issueLoan({ copyId, memberId, days: 7 })).error;

    expect(await reason()).toContain("закрыта выдача");
    data(await setMemberBlocked(memberId, false));
    expect(await reason()).toContain("просроченная");
    await query("UPDATE loans SET due_on = due_on + 10 WHERE id = $1", [loans[0].loanId]);
    expect(await reason()).toContain("предел");
    data(await returnLoan({ loanId: loans[0].loanId, outcome: "complete", note: "" }));
    expect(await reason()).toContain("на проверке");
  });
});

describe("одновременная выдача", () => {
  it("одну коробку получает только один участник", async () => {
    for (let round = 0; round < 10; round += 1) {
      const copyId = await addCopy();
      const members = [await addMember(), await addMember()];
      const results = await Promise.all(members.map((memberId) => issueLoan({ copyId, memberId, days: 7 })));
      expect(results.filter((r) => r.ok)).toHaveLength(1);
      expect(refusal(results.find((r) => !r.ok)!).error).toContain("на руках");
    }
  });

  it("участник с двумя играми не получает сразу две", async () => {
    for (let round = 0; round < 10; round += 1) {
      const memberId = await addMember();
      await addLoan({ memberId });
      await addLoan({ memberId });
      const copies = [await addCopy(), await addCopy()];
      const results = await Promise.all(copies.map((copyId) => issueLoan({ copyId, memberId, days: 7 })));
      expect(results.filter((r) => r.ok)).toHaveLength(1);
      expect(refusal(results.find((r) => !r.ok)!).error).toContain("предел");
      expect(await listOpenLoans({ memberId })).toHaveLength(3);
    }
  });
});

describe("возврат", () => {
  it.each<[Outcome, string, string]>([
    ["complete", "", "ready"],
    ["incomplete", "Нет кубика", "service"],
    ["lost", "Потеряли в поездке", "lost"],
  ])("с итогом %s меняет состояние экземпляра", async (outcome, note, status) => {
    const { loanId, copyId } = await addLoan();
    data(await returnLoan({ loanId, outcome, note }));
    expect(await copyRow(copyId)).toEqual({ status, note });
    const loan = await getLoan(loanId);
    expect(loan).toMatchObject({ outcome, returnNote: note, overdue: false, canRenew: false });
    expect(loan?.returnedAt).toMatch(/^\d{4}-\d\d-\d\dT.*Z$/);
  });

  it.each<Outcome>(["incomplete", "lost"])("с итогом %s требует комментарий", async (outcome) => {
    const { loanId } = await addLoan();
    expect(refusal(await returnLoan({ loanId, outcome, note: "  " })).field).toBe("note");
    expect((await getLoan(loanId))?.returnedAt).toBeNull();
  });

  it("отклоняет неизвестный итог, длинный комментарий и чужой номер", async () => {
    const { loanId } = await addLoan();
    expect(refusal(await returnLoan({ loanId, outcome: "toString" as Outcome, note: "" })).field).toBe("outcome");
    expect(refusal(await returnLoan({ loanId, outcome: "lost", note: "я".repeat(1001) })).field).toBe("note");
    expect((await returnLoan({ loanId: 999, outcome: "complete", note: "" })).ok).toBe(false);
    expect((await returnLoan({ loanId: 3_000_000_000, outcome: "complete", note: "" })).ok).toBe(false);
  });

  it("перенос строки из формы считает одним символом, как поле ввода", async () => {
    const { loanId, copyId } = await addLoan();
    const note = "а\r\n".repeat(499) + "аа";
    expect(await returnLoan({ loanId, outcome: "incomplete", note })).toEqual({ ok: true, data: undefined });
    expect((await copyRow(copyId)).note).toBe("а\n".repeat(499) + "аа");
  });

  it("принимает просроченную игру от участника с закрытой выдачей", async () => {
    const { loanId, memberId } = await addLoan({ daysLeft: -10 });
    data(await setMemberBlocked(memberId, true));
    expect((await returnLoan({ loanId, outcome: "complete", note: "" })).ok).toBe(true);
  });

  it("повторный возврат отклоняет и ничего не меняет", async () => {
    const { loanId, copyId } = await addLoan();
    data(await returnLoan({ loanId, outcome: "complete", note: "" }));
    const again = await returnLoan({ loanId, outcome: "lost", note: "Ошибка" });
    expect(refusal(again).error).toContain("уже принят");
    expect((await copyRow(copyId)).status).toBe("ready");
  });

  it("из двух одновременных возвратов проходит один", async () => {
    const { loanId } = await addLoan();
    const results = await Promise.all([1, 2].map(() => returnLoan({ loanId, outcome: "complete", note: "" })));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
  });
});

describe("продление", () => {
  it("добавляет 7 дней к текущему сроку и только один раз", async () => {
    const { loanId } = await addLoan({ daysLeft: 3 });
    expect(data(await renewLoan(loanId)).dueOn).toBe(await clubDate(10));
    expect(await getLoan(loanId)).toMatchObject({ renewals: 1, canRenew: false });
    expect(refusal(await renewLoan(loanId)).error).toContain("уже продлевали");
    expect((await getLoan(loanId))?.dueOn).toBe(await clubDate(10));
  });

  it("из двух одновременных продлений проходит одно", async () => {
    const { loanId } = await addLoan({ daysLeft: 3 });
    const results = await Promise.all([renewLoan(loanId), renewLoan(loanId)]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect((await getLoan(loanId))?.dueOn).toBe(await clubDate(10));
  });

  it("в день срока можно, на следующий день нельзя", async () => {
    expect((await renewLoan((await addLoan({ daysLeft: 0 })).loanId)).ok).toBe(true);
    const late = await addLoan({ daysLeft: -1 });
    expect((await getLoan(late.loanId))?.canRenew).toBe(false);
    expect(refusal(await renewLoan(late.loanId)).error).toContain("Срок уже прошёл");
  });

  it("нельзя при закрытой выдаче, после возврата и для неизвестной выдачи", async () => {
    const blocked = await addLoan({ memberId: await addMember(true) });
    expect((await getLoan(blocked.loanId))?.canRenew).toBe(false);
    expect(refusal(await renewLoan(blocked.loanId)).error).toContain("закрыта выдача");
    data(await returnLoan({ loanId: blocked.loanId, outcome: "complete", note: "" }));
    expect(refusal(await renewLoan(blocked.loanId)).error).toContain("уже вернули");
    expect((await renewLoan(999)).ok).toBe(false);
    expect((await renewLoan(NaN)).ok).toBe(false);
  });
});

describe("списки", () => {
  it("игры на руках идут от самых просроченных", async () => {
    const later = await addLoan({ daysLeft: 9 });
    const late = await addLoan({ daysLeft: -4 });
    const soon = await addLoan({ daysLeft: 1 });
    expect((await listOpenLoans()).map((l) => l.id)).toEqual([late.loanId, soon.loanId, later.loanId]);
    expect((await listOpenLoans({ memberId: soon.memberId })).map((l) => l.id)).toEqual([soon.loanId]);
    expect(await listOpenLoans({ memberId: 3_000_000_000 })).toEqual([]);
  });

  it("журнал делится по 50 и ищет по игре, номеру и участнику", async () => {
    const copyId = await addCopy(await addGame("Каркассон"));
    const memberId = await addMember();
    await query(
      `INSERT INTO loans (copy_id, member_id, issued_at, due_on, returned_at, outcome)
       SELECT $1, $2, now() - n * interval '1 day', current_date, now(), 'complete' FROM generate_series(1, 51) n`,
      [copyId, memberId],
    );
    const first = await listLoanHistory();
    expect([first.loans.length, first.hasMore]).toEqual([50, true]);
    const second = await listLoanHistory({ page: 2 });
    expect([second.loans.length, second.hasMore]).toEqual([1, false]);
    expect((await listLoanHistory({ page: 9e15 })).loans).toHaveLength(50);

    await addLoan();
    expect((await listLoanHistory({ q: "каркасс", page: 2 })).loans).toHaveLength(1);
    expect((await listLoanHistory({ q: "%" })).loans).toHaveLength(0);
    expect((await listLoanHistory({ copyId, page: 2 })).loans).toHaveLength(1);
    expect((await listLoanHistory({ memberId, page: 2 })).loans).toHaveLength(1);
  });

  it("сводка считает просроченные и как просроченные, и как игры на руках", async () => {
    await addLoan();
    await addLoan({ daysLeft: -1 });
    await addCopy();
    await addCopy(undefined, "service");
    await addCopy(undefined, "retired");
    await addCopy(undefined, "lost");
    expect(await getDeskStats()).toEqual({ onLoan: 2, overdue: 1, inService: 1, available: 1 });
  });
});
