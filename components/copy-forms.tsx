"use client";

import Link from "next/link";
import { copyAction, createCopyAction } from "@/app/desk/actions";
import type { Loan, StaffCopy } from "@/lib/types";
import { Submit, useForm } from "./form";
import { RenewButton } from "./renew-button";

export function NewCopyForm({ gameId }: { gameId: number }) {
  const { pending, formProps, field, value, message } = useForm(createCopyAction, { clear: true });
  const inventoryNo = field("inventoryNo");
  return (
    <form {...formProps} className="form">
      <input type="hidden" name="id" value={gameId} />
      <div className="field">
        <label htmlFor={inventoryNo.id}>Инвентарный номер</label>
        <input {...inventoryNo} required maxLength={20} autoComplete="off" defaultValue={value("inventoryNo")} />
        <p className="hint">Напишите его на коробке, например НИ-001.</p>
      </div>
      {message}
      <Submit pending={pending} busy="Добавляем…">
        Добавить экземпляр
      </Submit>
    </form>
  );
}

/** Набор действий повторяет таблицу состояний в docs/PRD.md */
export function CopyActions({ copy, loan }: { copy: StaffCopy; loan?: Loan }) {
  const { pending, formProps, field, value, message } = useForm(copyAction);
  const { state } = copy;
  const note = field("note");
  const onLoan = state === "loaned" || state === "overdue";

  return (
    <div className="copy-actions">
      <div className="actions">
        {state === "available" && (
          <Link href={`/desk?copy=${copy.id}`} className="btn btn-main">
            Выдать
          </Link>
        )}
        {onLoan && copy.loanId && (
          <Link href={`/desk/loans/${copy.loanId}/return`} className="btn btn-main">
            Принять возврат
          </Link>
        )}
        {state === "loaned" && loan && <RenewButton loan={loan} />}
        {(state === "retired" || state === "lost" || state === "service") && (
          <form {...formProps}>
            <input type="hidden" name="id" value={copy.id} />
            <input type="hidden" name="intent" value="restore" />
            <Submit pending={pending} busy="Возвращаем…">
              Вернуть в фонд
            </Submit>
          </form>
        )}
        {state === "available" && (
          <details className="reveal">
            <summary className="btn">На проверку</summary>
            <form {...formProps} className="reveal-body">
              <input type="hidden" name="id" value={copy.id} />
              <input type="hidden" name="intent" value="service" />
              <div className="field">
                <label htmlFor={note.id}>Что проверить</label>
                <input {...note} maxLength={1000} autoComplete="off" defaultValue={value("note")} />
              </div>
              <p>Пока экземпляр на проверке, выдать его нельзя.</p>
              <Submit pending={pending} busy="Отправляем…">
                Отправить на проверку
              </Submit>
            </form>
          </details>
        )}
        {(state === "available" || state === "service" || state === "lost") && (
          <details className="reveal">
            <summary className="btn">Списать</summary>
            <form {...formProps} className="reveal-body">
              <input type="hidden" name="id" value={copy.id} />
              <input type="hidden" name="intent" value="retire" />
              <p>
                Списать {copy.inventoryNo}? Экземпляр исчезнет из каталога. Если передумаете, его можно вернуть в
                фонд.
              </p>
              <Submit pending={pending} busy="Списываем…" className="btn btn-danger">
                Списать экземпляр
              </Submit>
            </form>
          </details>
        )}
      </div>
      {message}
    </div>
  );
}
