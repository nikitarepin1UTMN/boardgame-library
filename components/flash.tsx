"use client";

import { useEffect } from "react";

/** Подтверждение после перехода. Метку из адреса убираем, чтобы оно не повторялось при обновлении */
export function Flash({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    window.history.replaceState(null, "", window.location.pathname);
  }, []);
  return (
    <p className="message" role="status" data-kind="ok">
      {children}
    </p>
  );
}
