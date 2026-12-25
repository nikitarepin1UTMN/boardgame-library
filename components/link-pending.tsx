"use client";

import { useLinkStatus } from "next/link";

/**
 * Метка внутри ссылки, пока следующая страница собирается. loading.tsx здесь не подходит:
 * без JS страница так и осталась бы на «Загружаем»
 */
export function LinkPending() {
  const { pending } = useLinkStatus();
  return <span hidden data-pending={pending || undefined} />;
}
