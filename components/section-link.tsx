"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Ссылка в другую половину сервиса: из каталога к дежурному и обратно */
export function SectionLink() {
  const atDesk = usePathname().startsWith("/desk");
  return (
    <Link href={atDesk ? "/" : "/desk"} className="site-link">
      {atDesk ? "Каталог" : "Для дежурного"}
    </Link>
  );
}
