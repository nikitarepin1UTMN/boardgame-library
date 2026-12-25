import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Страница не найдена" };

export default function NotFound() {
  return (
    <div className="plain">
      <h1>Такой страницы нет</h1>
      <p>Проверьте адрес или найдите игру в каталоге.</p>
      <Link href="/" className="btn btn-main">
        Открыть каталог
      </Link>
    </div>
  );
}
