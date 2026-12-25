import type { Metadata } from "next";
import { DeskNav } from "@/components/desk-nav";
import { requireStaff } from "@/lib/auth";
import { logoutAction } from "./actions";

export const metadata: Metadata = { robots: { index: false } };

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  // Страницы и действия проверяют вход сами. Здесь проверка нужна, чтобы без входа
  // ответ был настоящим перенаправлением, а не страницей загрузки
  await requireStaff();
  return (
    <div className="wrap desk">
      <nav className="desk-nav" aria-label="Разделы дежурного">
        <DeskNav />
        <form action={logoutAction}>
          <button className="btn-text">Выйти</button>
        </form>
      </nav>
      {children}
    </div>
  );
}
