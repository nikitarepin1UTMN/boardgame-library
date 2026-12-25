"use client";

import { CATEGORY_LABELS, type Category } from "@/lib/types";
import styles from "./catalog-filters.module.css";
import { useQueryForm } from "./use-query-form";

export type Filters = { q: string; players: string; category: string; available: string };

const categories = [["", "Все"], ...Object.entries(CATEGORY_LABELS)] as [Category | "", string][];

export function CatalogFilters({ current }: { current: Filters }) {
  const { values, pending, set, apply, formProps } = useQueryForm(current);
  return (
    <form {...formProps} role="search" className={styles.form} aria-busy={pending}>
      <div className={`field ${styles.search}`}>
        <label htmlFor="q">Название игры</label>
        <input
          id="q"
          name="q"
          type="search"
          maxLength={100}
          value={values.q}
          onChange={(event) => set({ q: event.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor="players">Сколько вас</label>
        <select
          id="players"
          name="players"
          value={values.players}
          onChange={(event) => apply({ players: event.target.value })}
        >
          <option value="">Не важно</option>
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i} value={i + 1}>
              {i + 1}
            </option>
          ))}
        </select>
      </div>
      <label className="choice">
        <input
          type="checkbox"
          name="available"
          value="1"
          checked={values.available === "1"}
          onChange={(event) => apply({ available: event.target.checked ? "1" : "" })}
        />
        Есть на полке
      </label>
      <button className="btn">Найти</button>
      <fieldset className={styles.categories}>
        <legend className="legend">Категория</legend>
        <div>
          {categories.map(([value, label]) => (
            <label key={value} className={`${styles.category} ${value ? styles[value] : ""}`}>
              <input
                className="sr-only"
                type="radio"
                name="category"
                value={value}
                checked={values.category === value}
                onChange={() => apply({ category: value })}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    </form>
  );
}
