"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import { formatDate, partsText } from "@/components/format";
import { toId } from "@/components/params";
import { logout, requireStaff } from "@/lib/auth";
import { createCopy, restoreCopy, retireCopy, sendCopyToService } from "@/lib/copies";
import { createGame, updateGame } from "@/lib/games";
import { getLoan, issueLoan, renewLoan, returnLoan } from "@/lib/loans";
import { createMember, setMemberBlocked, updateMember } from "@/lib/members";
import type { GameInput, MemberInput, Outcome, Result } from "@/lib/types";

function text(data: FormData, name: string) {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
}

function texts(data: FormData, name: string) {
  return data.getAll(name).filter((value) => typeof value === "string");
}

/** Пустое и нецелое превращается в NaN: такое число lib отклонит с объяснением */
function integer(value: string) {
  return /^\s*\d+\s*$/.test(value) ? Number(value) : NaN;
}

function refuse(data: FormData, message: string, field?: string): FormState {
  const values: Record<string, string[]> = {};
  for (const name of new Set(data.keys())) {
    if (!name.startsWith("$ACTION")) values[name] = texts(data, name);
  }
  return { message, field, values };
}

function answer(result: Result<unknown>, data: FormData, message: string): FormState {
  if (!result.ok) return refuse(data, result.error, result.field);
  revalidatePath("/", "layout");
  return { ok: true, message };
}

const STALE = "Страница устарела. Обновите её и повторите";

export async function logoutAction() {
  await requireStaff();
  await logout();
  redirect("/");
}

export async function issueAction(_: FormState, data: FormData): Promise<FormState> {
  await requireStaff();
  const memberId = toId(text(data, "memberId"));
  const copyId = toId(text(data, "copyId"));
  if (!memberId) return refuse(data, "Выберите участника", "memberId");
  if (!copyId) return refuse(data, "Выберите экземпляр", "copyId");
  const result = await issueLoan({ copyId, memberId, days: integer(text(data, "days")) });
  return answer(result, data, result.ok ? `Игра выдана. Вернуть до ${formatDate(result.data.dueOn)}` : "");
}

export async function renewAction(_: FormState, data: FormData): Promise<FormState> {
  await requireStaff();
  const loanId = toId(text(data, "id"));
  if (!loanId) return refuse(data, STALE);
  const result = await renewLoan(loanId);
  return answer(result, data, result.ok ? `Продлено до ${formatDate(result.data.dueOn)}` : "");
}

export async function returnAction(_: FormState, data: FormData): Promise<FormState> {
  await requireStaff();
  const loanId = toId(text(data, "id"));
  if (!loanId) return refuse(data, STALE);
  const loan = await getLoan(loanId);
  if (!loan) return refuse(data, STALE);

  const present = new Set(texts(data, "part"));
  const missing = loan.parts.filter((_, index) => !present.has(String(index)));
  const chosen = text(data, "outcome");
  let note = text(data, "note");
  let outcome: Outcome;

  if (chosen === "lost") {
    if (text(data, "confirmLost") !== "1") {
      return refuse(data, "Подтвердите, что игра утеряна", "confirmLost");
    }
    outcome = "lost";
  } else if (chosen === "" && present.size === 0) {
    return refuse(data, "Отметьте детали, которые есть в коробке, или выберите итог", "outcome");
  } else if (missing.length > 0) {
    if (chosen === "complete") {
      return refuse(data, "Отмечены не все детали. Отметьте остальные или выберите недостачу", "outcome");
    }
    outcome = "incomplete";
    note ||= partsText(missing);
  } else {
    outcome = chosen === "incomplete" ? "incomplete" : "complete";
  }

  const result = await returnLoan({ loanId, outcome, note });
  if (!result.ok) return refuse(data, result.error, result.field);
  revalidatePath("/", "layout");
  redirect(`/desk?returned=${loanId}`);
}

export async function copyAction(_: FormState, data: FormData): Promise<FormState> {
  await requireStaff();
  const copyId = toId(text(data, "id"));
  if (!copyId) return refuse(data, STALE);
  switch (text(data, "intent")) {
    case "service":
      return answer(await sendCopyToService(copyId, text(data, "note")), data, "Экземпляр отправлен на проверку");
    case "restore":
      return answer(await restoreCopy(copyId), data, "Экземпляр снова на полке");
    case "retire":
      return answer(await retireCopy(copyId), data, "Экземпляр списан");
    default:
      return refuse(data, STALE);
  }
}

export async function createCopyAction(_: FormState, data: FormData): Promise<FormState> {
  await requireStaff();
  const gameId = toId(text(data, "id"));
  if (!gameId) return refuse(data, STALE);
  const inventoryNo = text(data, "inventoryNo");
  return answer(await createCopy({ gameId, inventoryNo }), data, `Экземпляр ${inventoryNo.trim()} добавлен`);
}

function memberInput(data: FormData): MemberInput {
  return { cardNo: text(data, "cardNo"), name: text(data, "name"), contact: text(data, "contact") };
}

export async function createMemberAction(_: FormState, data: FormData): Promise<FormState> {
  await requireStaff();
  const result = await createMember(memberInput(data));
  if (!result.ok) return refuse(data, result.error, result.field);
  revalidatePath("/", "layout");
  redirect(`/desk/members/${result.data.id}?created=1`);
}

export async function updateMemberAction(_: FormState, data: FormData): Promise<FormState> {
  await requireStaff();
  const id = toId(text(data, "id"));
  if (!id) return refuse(data, STALE);
  return answer(await updateMember(id, memberInput(data)), data, "Данные участника сохранены");
}

export async function blockMemberAction(_: FormState, data: FormData): Promise<FormState> {
  await requireStaff();
  const id = toId(text(data, "id"));
  if (!id) return refuse(data, STALE);
  const blocked = text(data, "blocked") === "1";
  return answer(
    await setMemberBlocked(id, blocked),
    data,
    blocked ? "Выдача закрыта. Вернуть игры участник сможет" : "Выдача открыта",
  );
}

function gameInput(data: FormData): GameInput {
  const quantities = texts(data, "partQuantity");
  return {
    title: text(data, "title"),
    category: text(data, "category"),
    description: text(data, "description"),
    playersMin: integer(text(data, "playersMin")),
    playersMax: integer(text(data, "playersMax")),
    minutes: integer(text(data, "minutes")),
    ageMin: integer(text(data, "ageMin")),
    parts: texts(data, "partName")
      .map((name, index) => ({ name, quantity: quantities[index] ?? "" }))
      .filter((part) => part.name.trim() || part.quantity.trim())
      .map((part) => ({ name: part.name, quantity: integer(part.quantity) })),
  };
}

export async function createGameAction(_: FormState, data: FormData): Promise<FormState> {
  await requireStaff();
  const result = await createGame(gameInput(data));
  if (!result.ok) return refuse(data, result.error, result.field);
  revalidatePath("/", "layout");
  redirect(`/desk/games/${result.data.id}?created=1`);
}

export async function updateGameAction(_: FormState, data: FormData): Promise<FormState> {
  await requireStaff();
  const id = toId(text(data, "id"));
  if (!id) return refuse(data, STALE);
  return answer(await updateGame(id, gameInput(data)), data, "Игра сохранена");
}
