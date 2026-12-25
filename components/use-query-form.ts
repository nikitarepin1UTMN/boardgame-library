"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";

/**
 * Фильтры живут в адресе. Поля повторяют адрес, даже если его сменили ссылкой
 * или кнопкой «назад». Без JS форма отправляется обычным GET.
 */
export function useQueryForm<T extends Record<string, string>>(current: T) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [values, setValues] = useState(current);
  const [seen, setSeen] = useState(current);

  if (Object.keys(current).some((key) => current[key] !== seen[key])) {
    setSeen(current);
    setValues(current);
  }

  function go(next: T) {
    const query = new URLSearchParams(Object.entries(next).filter(([, value]) => value.trim()));
    startTransition(() => router.push(query.size ? `${pathname}?${query}` : pathname, { scroll: false }));
  }

  return {
    values,
    pending,
    set: (patch: Partial<T>) => setValues({ ...values, ...patch }),
    apply: (patch: Partial<T>) => {
      const next = { ...values, ...patch };
      setValues(next);
      go(next);
    },
    formProps: {
      action: pathname,
      onSubmit: (event: React.FormEvent) => {
        event.preventDefault();
        go(values);
      },
    },
  };
}
