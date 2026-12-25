"use client";

import { useState } from "react";
import { returnAction } from "@/app/desk/actions";
import { OUTCOME_LABELS, type GamePart, type Outcome } from "@/lib/types";
import { partsText } from "./format";
import { Submit, useForm } from "./form";

const RESULT: Record<Outcome, string> = {
  complete: "Экземпляр вернётся на полку.",
  incomplete: "Экземпляр уйдёт на проверку, выдать его будет нельзя.",
  lost: "Экземпляр исчезнет из каталога.",
};

export function ReturnForm({ loanId, parts }: { loanId: number; parts: GamePart[] }) {
  const { state, pending, formProps, field, value, message } = useForm(returnAction);
  const [present, setPresent] = useState(() => new Set(state.values?.part?.map(Number)));
  const [outcome, setOutcome] = useState(value("outcome"));
  const [note, setNote] = useState(value("note"));
  // Пока дежурный не правил комментарий сам, он повторяет неотмеченные детали
  const [noteEdited, setNoteEdited] = useState(Boolean(value("note")));
  const allPresent = present.size === parts.length;
  const noteField = field("note");

  function choose(next: string, set = present) {
    setOutcome(next);
    if (!noteEdited) {
      const missing = parts.filter((_, index) => !set.has(index));
      setNote(next === "incomplete" && missing.length > 0 ? partsText(missing) : "");
    }
  }

  function mark(set: Set<number>) {
    setPresent(set);
    if (outcome !== "lost") choose(set.size === parts.length ? "complete" : "incomplete", set);
  }

  function toggle(index: number) {
    const next = new Set(present);
    if (!next.delete(index)) next.add(index);
    mark(next);
  }

  return (
    <form {...formProps} className="form return-form">
      <input type="hidden" name="id" value={loanId} />
      {parts.length > 0 && (
        <fieldset className="parts">
          <legend className="h2">Что есть в коробке</legend>
          <p className="hint">Отметьте то, что на месте. Итог и комментарий заполнятся по отметкам.</p>
          <ul>
            {parts.map((part, index) => (
              <li key={index}>
                <label className="choice">
                  <input
                    type="checkbox"
                    name="part"
                    value={index}
                    checked={present.has(index)}
                    onChange={() => toggle(index)}
                  />
                  <span>{part.name}</span>
                  <span className="quantity">{part.quantity} шт.</span>
                </label>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="btn needs-js"
            disabled={allPresent}
            onClick={() => mark(new Set(parts.keys()))}
          >
            Отметить всё
          </button>
        </fieldset>
      )}
      <fieldset>
        <legend className="h2">Итог</legend>
        {(Object.keys(OUTCOME_LABELS) as Outcome[]).map((key) => (
          <label key={key} className="choice outcome">
            <input
              type="radio"
              name="outcome"
              value={key}
              checked={outcome === key}
              // До первой отметки итог открыт: без JS дежурный выбирает его сам
              disabled={key === "complete" && present.size > 0 && !allPresent}
              onChange={() => choose(key)}
            />
            <span>
              <span className="strong">{OUTCOME_LABELS[key]}</span>
              <span className="sub">{RESULT[key]}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="field">
        <label htmlFor={noteField.id}>Комментарий</label>
        <textarea
          {...noteField}
          maxLength={1000}
          value={note}
          onChange={(event) => {
            setNote(event.target.value);
            setNoteEdited(event.target.value !== "");
          }}
        />
        <p className="hint">Нужен, если чего-то не хватает, коробка повреждена или игра утеряна.</p>
      </div>
      <label className="choice confirm-lost">
        <input type="checkbox" {...field("confirmLost")} value="1" />
        Да, игра утеряна: участник её не вернёт
      </label>
      {message}
      <Submit pending={pending} busy="Принимаем…" className="btn btn-main btn-big">
        Принять возврат
      </Submit>
    </form>
  );
}
