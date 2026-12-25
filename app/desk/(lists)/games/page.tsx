import type { Metadata } from "next";
import Link from "next/link";
import { minutes, players } from "@/components/format";
import { one, type SearchParams } from "@/components/params";
import { SearchForm } from "@/components/search-form";
import { requireStaff } from "@/lib/auth";
import { listGames } from "@/lib/games";
import { CATEGORY_LABELS } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Игры" };

export default async function GamesPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const q = one((await searchParams).q);
  const games = await listGames({ q: q || undefined });

  return (
    <>
      <div className="title-row">
        <h1>Игры</h1>
        <Link href="/desk/games/new" className="btn btn-main">
          Новая игра
        </Link>
      </div>
      <SearchForm q={q} label="Название игры" />
      {games.length > 0 ? (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Игра</th>
              <th scope="col">Категория</th>
              <th scope="col">Игроки</th>
              <th scope="col">Партия</th>
              <th scope="col">На полке</th>
            </tr>
          </thead>
          <tbody>
            {games.map((game) => (
              <tr key={game.id}>
                <td data-label="Игра">
                  <Link href={`/desk/games/${game.id}`} className="strong">
                    {game.title}
                  </Link>
                </td>
                <td data-label="Категория">{CATEGORY_LABELS[game.category]}</td>
                <td data-label="Игроки">{players(game)}</td>
                <td data-label="Партия">{minutes(game.minutes)}</td>
                <td data-label="На полке">
                  {game.copiesTotal > 0 ? `${game.copiesAvailable} из ${game.copiesTotal}` : "Нет экземпляров"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : q ? (
        <p>
          По запросу «{q}» игр нет. Проверьте написание или <Link href="/desk/games">откройте весь список</Link>.
        </p>
      ) : (
        <p>
          Игр пока нет. <Link href="/desk/games/new">Добавить первую игру</Link>
        </p>
      )}
    </>
  );
}
