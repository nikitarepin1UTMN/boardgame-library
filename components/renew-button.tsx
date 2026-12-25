"use client";

import { renewAction } from "@/app/desk/actions";
import { RENEWAL_DAYS, type Loan } from "@/lib/types";
import { plural } from "./format";
import { Submit, useForm } from "./form";

function whyNot(loan: Loan) {
  if (loan.renewals > 0) return "Уже продлена";
  // Просрочка и так видна в строке
  if (loan.overdue) return "";
  return "Участнику закрыта выдача";
}

export function RenewButton({ loan }: { loan: Loan }) {
  const { state, pending, formProps, message } = useForm(renewAction);
  return (
    <form {...formProps} className="inline-form">
      <input type="hidden" name="id" value={loan.id} />
      {loan.canRenew ? (
        <Submit pending={pending} busy="Продлеваем…" className="btn-text">
          Продлить на {plural(RENEWAL_DAYS, "день", "дня", "дней")}
          <span className="sr-only">
            : {loan.gameTitle}, {loan.inventoryNo}
          </span>
        </Submit>
      ) : (
        !state.message && <span className="hint">{whyNot(loan)}</span>
      )}
      {message}
    </form>
  );
}
