"use client";

import { useState } from "react";
import { createGameAction, updateGameAction } from "@/app/desk/actions";
import { CATEGORY_LABELS, type GameDetails } from "@/lib/types";
import { Submit, useForm, type FormAction } from "./form";

type Row = { key: number; name: string; quantity: string };

function GameForm({ action, game, submit }: { action: FormAction; game?: GameDetails; submit: string }) {
  const { state, pending, formProps, field, value, message } = useForm(action);
  const [rows, setRows] = useState<Row[]>(() => {
    const sent = state.values?.partName?.map((name, i) => ({ name, quantity: state.values?.partQuantity?.[i] ?? "" }));
    const saved = game?.parts.map((part) => ({ name: part.name, quantity: String(part.quantity) })) ?? [];
    // Пустые строки в конце нужны и без JS, сервер их пропускает
    const blank = Array.from({ length: game ? 1 : 3 }, () => ({ name: "", quantity: "" }));
    return (sent ?? [...saved, ...blank]).map((row, key) => ({ key, ...row }));
  });
  const title = field("title");
  const category = field("category");
  const description = field("description");
  const parts = field("parts");

  const number = (name: "playersMin" | "playersMax" | "minutes" | "ageMin", label: string, min: number, max: number) => {
    const attributes = field(name);
    return (
      <div className="field">
        <label htmlFor={attributes.id}>{label}</label>
        <input {...attributes} type="number" inputMode="numeric" required min={min} max={max} defaultValue={value(name, game?.[name])} />
      </div>
    );
  };

  return (
    <form {...formProps} className="form">
      {game && <input type="hidden" name="id" value={game.id} />}
      <div className="field">
        <label htmlFor={title.id}>Название</label>
        <input {...title} required maxLength={120} autoComplete="off" defaultValue={value("title", game?.title)} />
      </div>
      <div className="field">
        <label htmlFor={category.id}>Категория</label>
        <select {...category} required defaultValue={value("category", game?.category)}>
          <option value="">Выберите категорию</option>
          {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="field-row">
        {number("playersMin", "Игроков от", 1, 99)}
        {number("playersMax", "Игроков до", 1, 99)}
        {number("minutes", "Партия, минут", 1, 1440)}
        {number("ageMin", "Возраст от, лет", 0, 99)}
      </div>
      <div className="field">
        <label htmlFor={description.id}>Описание для каталога</label>
        <textarea {...description} maxLength={2000} defaultValue={value("description", game?.description)} />
      </div>
      <fieldset
        id={parts.id}
        className="part-rows"
        aria-describedby={"aria-describedby" in parts ? parts["aria-describedby"] : undefined}
      >
        <legend className="legend">Комплект</legend>
        <p className="hint">По этому списку проверяют коробку при возврате. Пустые строки не сохранятся.</p>
        <div className="part-row part-head" aria-hidden="true">
          <span>Деталь</span>
          <span>Штук</span>
        </div>
        {rows.map((row, index) => (
          <div key={row.key} className="part-row">
            <input name="partName" aria-label={`Деталь ${index + 1}`} placeholder="Деталь" maxLength={80} autoComplete="off" defaultValue={row.name} />
            <input
              name="partQuantity"
              aria-label={`Деталь ${index + 1}, штук`}
              placeholder="Штук"
              type="number"
              inputMode="numeric"
              min={1}
              max={9999}
              defaultValue={row.quantity}
            />
            <button
              type="button"
              className="btn-text needs-js"
              aria-label={`Убрать деталь ${index + 1}`}
              onClick={() => setRows(rows.filter((item) => item !== row))}
            >
              Убрать
            </button>
          </div>
        ))}
        <button
          type="button"
          className="btn needs-js"
          onClick={() =>
            setRows([...rows, { key: Math.max(-1, ...rows.map((row) => row.key)) + 1, name: "", quantity: "" }])
          }
        >
          Добавить деталь
        </button>
      </fieldset>
      {message}
      <Submit pending={pending} busy="Сохраняем…">
        {submit}
      </Submit>
    </form>
  );
}

export function NewGameForm() {
  return <GameForm action={createGameAction} submit="Добавить игру" />;
}

export function EditGameForm({ game }: { game: GameDetails }) {
  return <GameForm action={updateGameAction} game={game} submit="Сохранить игру" />;
}
