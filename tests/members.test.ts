import { beforeEach, expect, it } from "vitest";
import { createMember, getMember, listMembers, setMemberBlocked, updateMember } from "@/lib/members";
import { addLoan, addMember, clearDatabase, data, refusal } from "./helpers";

beforeEach(clearDatabase);

const vera = { cardNo: "Б-001", name: "Вера", contact: "@demo_vera" };

it("добавляет, изменяет и находит участника", async () => {
  const { id } = data(await createMember({ ...vera, name: " Вера " }));
  expect(await getMember(id)).toEqual({ id, ...vera, blocked: false, openLoans: 0, overdueLoans: 0 });
  data(await updateMember(id, { ...vera, name: "Вера Кузьмина", contact: "" }));
  for (const q of ["кузьм", "б-001"]) expect((await listMembers(q)).map((m) => m.id)).toEqual([id]);
  expect(await listMembers("_")).toEqual([]);
});

it("номер билета не повторяется без учёта регистра", async () => {
  data(await createMember(vera));
  const { id } = data(await createMember({ ...vera, cardNo: "Б-002" }));
  expect(refusal(await createMember({ ...vera, cardNo: "б-001" })).field).toBe("cardNo");
  expect(refusal(await updateMember(id, vera)).field).toBe("cardNo");
});

it("проверяет поля", async () => {
  expect(refusal(await createMember({ ...vera, cardNo: "" })).field).toBe("cardNo");
  expect(refusal(await createMember({ ...vera, cardNo: "1".repeat(21) })).field).toBe("cardNo");
  expect(refusal(await createMember({ ...vera, name: " " })).field).toBe("name");
  expect(refusal(await createMember({ ...vera, name: "я".repeat(121) })).field).toBe("name");
  expect(refusal(await createMember({ ...vera, contact: "я".repeat(201) })).field).toBe("contact");
});

it("считает игры на руках и просроченные", async () => {
  const memberId = await addMember();
  await addLoan({ memberId });
  await addLoan({ memberId, daysLeft: -1 });
  expect(await getMember(memberId)).toMatchObject({ openLoans: 2, overdueLoans: 1 });
});

it("закрывает выдачу участнику с играми на руках и открывает снова", async () => {
  const { memberId } = await addLoan();
  data(await setMemberBlocked(memberId, true));
  expect(await getMember(memberId)).toMatchObject({ blocked: true, openLoans: 1 });
  data(await setMemberBlocked(memberId, false));
  expect((await getMember(memberId))?.blocked).toBe(false);
});

it("неизвестный участник", async () => {
  for (const id of [999, NaN, 3_000_000_000]) {
    expect(await getMember(id)).toBeNull();
    expect((await updateMember(id, vera)).ok).toBe(false);
    expect((await setMemberBlocked(id, true)).ok).toBe(false);
  }
});
