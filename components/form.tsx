"use client";

import { startTransition, useActionState, useEffect, useId, useRef } from "react";

export type FormState = {
  ok?: boolean;
  message?: string;
  field?: string;
  /** Введённое. Нужно, когда форма отправлена без JS и страница собирается заново */
  values?: Record<string, string[]>;
};

export type FormAction = (state: FormState, data: FormData) => Promise<FormState>;

/**
 * Номер записи передавайте скрытым полем, а не через action.bind: при отправке без JS
 * bind внутри этого же компонента зацикливает серверный рендер React
 */
export function useForm(action: FormAction, { clear = false } = {}) {
  const [state, dispatch, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  const uid = useId();

  useEffect(() => {
    if (clear && state.ok) ref.current?.reset();
  }, [clear, state]);

  return {
    state,
    pending,
    formProps: {
      ref,
      action: dispatch,
      // React очищает форму после действия, даже если пришёл отказ. Своя отправка сохраняет введённое
      onSubmit: (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      },
    },
    value: (name: string, initial: string | number = "") => state.values?.[name]?.[0] ?? String(initial),
    /** Атрибуты поля. На странице бывает несколько одинаковых форм, поэтому id у каждой свой */
    field: (name: string) => ({
      id: `${uid}-${name}`,
      name,
      ...(state.field === name && { "aria-invalid": true, "aria-describedby": `${uid}-message` }),
    }),
    message: (
      <p className="message" role="status" data-kind={state.ok ? "ok" : "error"} id={`${uid}-message`}>
        {state.message}
      </p>
    ),
  };
}

export function Submit({
  pending,
  busy,
  className = "btn btn-main",
  children,
}: {
  pending: boolean;
  busy: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button className={className} disabled={pending}>
      {pending ? busy : children}
    </button>
  );
}
