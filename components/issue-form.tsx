"use client";

import Link from "next/link";
import { issueAction } from "@/app/desk/actions";
import { DEFAULT_TERM, LOAN_TERMS, MAX_OPEN_LOANS, type MemberSummary, type StaffCopy } from "@/lib/types";
import { plural } from "./format";
import { Submit, useForm } from "./form";

function obstacle(member: MemberSummary) {
  if (member.blocked) return ", выдача закрыта";
  if (member.overdueLoans > 0) return ", есть просрочка";
  if (member.openLoans >= MAX_OPEN_LOANS)
    return `, уже ${plural(member.openLoans, "игра", "игры", "игр")} на руках`;
  return "";
}

export function IssueForm({
  members,
  copies,
  memberId,
  copyId,
}: {
  members: MemberSummary[];
  copies: StaffCopy[];
  memberId: number | null;
  copyId: number | null;
}) {
  const { pending, formProps, field, value, message } = useForm(issueAction, { clear: true });
  const member = field("memberId");
  const copy = field("copyId");
  const term = value("days", DEFAULT_TERM);
  // Проверка здесь, а не на странице: после выдачи последней коробки сообщение должно остаться
  if (copies.length === 0)
    return (
      <div className="form">
        {message}
        <p>
          Свободных коробок нет. Примите возврат или <Link href="/desk/games">добавьте экземпляр</Link>.
        </p>
      </div>
    );
  return (
    <form {...formProps} className="form">
      <div className="field">
        <label htmlFor={member.id}>Участник</label>
        <select {...member} required defaultValue={value("memberId", memberId ?? "")}>
          <option value="">Выберите участника</option>
          {members.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}, {item.cardNo}
              {obstacle(item)}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor={copy.id}>Коробка с полки</label>
        <select {...copy} required defaultValue={value("copyId", copyId ?? "")}>
          <option value="">Выберите игру</option>
          {copies.map((item) => (
            <option key={item.id} value={item.id}>
              {item.gameTitle}, {item.inventoryNo}
            </option>
          ))}
        </select>
      </div>
      <fieldset>
        <legend className="legend">Срок</legend>
        <div className="choices">
          {LOAN_TERMS.map((days) => (
            <label key={days} className="choice">
              <input type="radio" name="days" value={days} defaultChecked={term === String(days)} />
              {plural(days, "день", "дня", "дней")}
            </label>
          ))}
        </div>
      </fieldset>
      {message}
      <Submit pending={pending} busy="Выдаём…" className="btn btn-main btn-big">
        Выдать игру
      </Submit>
    </form>
  );
}
