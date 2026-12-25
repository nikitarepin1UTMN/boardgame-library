"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["/desk", "Выдача и возврат"],
  ["/desk/journal", "Журнал"],
  ["/desk/members", "Участники"],
  ["/desk/games", "Игры"],
];

export function DeskNav() {
  const pathname = usePathname();
  return (
    <ul>
      {links.map(([href, label]) => {
        const current = href === "/desk" ? pathname === href : pathname.startsWith(href);
        return (
          <li key={href}>
            <Link href={href} aria-current={current ? "page" : undefined}>
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
