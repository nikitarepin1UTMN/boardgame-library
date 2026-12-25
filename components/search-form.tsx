"use client";

import { useQueryForm } from "./use-query-form";

export function SearchForm({ q, label }: { q: string; label: string }) {
  const { values, pending, set, formProps } = useQueryForm({ q });
  return (
    <form {...formProps} role="search" className="search" aria-busy={pending}>
      <div className="field">
        <label htmlFor="q">{label}</label>
        <input
          id="q"
          name="q"
          type="search"
          maxLength={100}
          value={values.q}
          onChange={(event) => set({ q: event.target.value })}
        />
      </div>
      <button className="btn">Найти</button>
    </form>
  );
}
