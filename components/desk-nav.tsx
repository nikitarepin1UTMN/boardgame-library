"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LinkPending } from "./link-pending";

const links = [
  ["/desk", "Выдача"],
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
              <LinkPending />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
