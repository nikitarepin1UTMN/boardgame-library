"use client";

import type { Category } from "@/lib/types";
import styles from "./catalog-filters.module.css";
import { useQueryForm } from "./use-query-form";

export type Filters = { q: string; players: string; category: string; available: string };

const PLAYERS = [
  "один",
  "двое",
  "трое",
  "четверо",
  "пятеро",
  "шестеро",
  "семеро",
  "восемь",
  "девять",
  "десять",
  "одиннадцать",
  "двенадцать",
];

const CATEGORIES: Record<Category, string> = {
  strategy: "стратегию",
  family: "семейную игру",
  party: "игру для компании",
  coop: "кооператив",
  duel: "игру на двоих",
};

/** Фильтры читаются как фраза: «Нас четверо, поиграем в стратегию» */
export function CatalogFilters({ current }: { current: Filters }) {
  const { values, pending, set, apply, formProps } = useQueryForm(current);
  return (
    <form {...formProps} role="search" className={styles.form} aria-busy={pending}>
      <p className={styles.phrase}>
        <span>
          Нас{" "}
          <select
            name="players"
            aria-label="Сколько вас"
            value={values.players}
            onChange={(event) => apply({ players: event.target.value })}
          >
            <option value="">сколько угодно</option>
            {PLAYERS.map((word, index) => (
              <option key={word} value={index + 1}>
                {word}
              </option>
            ))}
          </select>
          ,
        </span>{" "}
        <span>
          поиграем в{" "}
          <select
            name="category"
            aria-label="Категория игры"
            className={values.category ? styles[values.category] : undefined}
            value={values.category}
            onChange={(event) => apply({ category: event.target.value })}
          >
            <option value="">любую игру</option>
            {Object.entries(CATEGORIES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </span>
      </p>
      <div className={styles.row}>
        <input
          name="q"
          type="search"
          aria-label="Название игры"
          placeholder="Или найдите по названию"
          maxLength={100}
          value={values.q}
          onChange={(event) => set({ q: event.target.value })}
        />
        <button className="btn">Найти</button>
        <label className="choice">
          <input
            type="checkbox"
            name="available"
            value="1"
            checked={values.available === "1"}
            onChange={(event) => apply({ available: event.target.checked ? "1" : "" })}
          />
          только те, что на полке
        </label>
      </div>
    </form>
  );
}
