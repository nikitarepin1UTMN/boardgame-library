import Link from "next/link";
import { CatalogFilters } from "@/components/catalog-filters";
import { plural } from "@/components/format";
import { one, type SearchParams } from "@/components/params";
import { Shelves } from "@/components/shelf";
import { listGames } from "@/lib/games";
import { CATEGORY_LABELS, MAX_OPEN_LOANS } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CatalogPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const category = one(params.category);
  const count = one(params.players);
  const filters = {
    q: one(params.q),
    players: /^([1-9]|1[0-2])$/.test(count) ? count : "",
    category: Object.hasOwn(CATEGORY_LABELS, category) ? category : "",
    available: one(params.available) === "1" ? "1" : "",
  };
  const games = await listGames({
    q: filters.q || undefined,
    players: filters.players ? Number(filters.players) : undefined,
    category: filters.category || undefined,
    available: filters.available === "1" || undefined,
  });
  const filtered = Object.values(filters).some(Boolean);
  const onShelf = games.filter((game) => game.copiesAvailable > 0).length;

  return (
    <>
      <div className="wrap catalog-head">
        <div>
          <h1>Берите игры домой</h1>
          <p>
            До {MAX_OPEN_LOANS} коробок сразу, на неделю или две. Выберите игру и скажите дежурному название.
          </p>
        </div>
        <CatalogFilters current={filters} />
        <p role="status">
          {games.length > 0 && (
            <>
              {filtered ? "Нашлось" : "Всего"} {plural(games.length, "игра", "игры", "игр")}, сейчас на полке{" "}
              {onShelf}.{" "}
            </>
          )}
          {games.length === 0 && filtered && "Такой игры в клубе нет. Попробуйте другое название или категорию. "}
          {games.length === 0 && !filtered && "В каталоге пока нет игр. Их добавляет дежурный. "}
          {filtered && <Link href="/">Показать все игры</Link>}
        </p>
      </div>
      {games.length > 0 && <Shelves games={games} />}
    </>
  );
}
