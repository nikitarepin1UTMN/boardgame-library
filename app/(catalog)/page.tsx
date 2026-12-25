import Link from "next/link";
import { CatalogFilters } from "@/components/catalog-filters";
import { plural } from "@/components/format";
import { one, type SearchParams } from "@/components/params";
import { Shelves } from "@/components/shelf";
import { listGames } from "@/lib/games";
import { CATEGORY_LABELS } from "@/lib/types";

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
          <h1>Что взять с полки</h1>
          <p>
            Выберите коробку и назовите её дежурному. Чем толще коробка, тем дольше партия. Пунктир на
            месте коробки значит, что игру сейчас не взять.
          </p>
        </div>
        <CatalogFilters current={filters} />
        <p role="status">
          {games.length > 0 && (
            <>
              {filtered ? "Нашлось" : "В клубе"} {plural(games.length, "игра", "игры", "игр")}, можно взять
              сейчас: {onShelf}.{" "}
            </>
          )}
          {games.length === 0 && filtered && "Ничего не нашлось. Уберите часть условий или сбросьте все. "}
          {games.length === 0 && !filtered && "В каталоге пока нет игр. Их добавляет дежурный. "}
          {filtered && <Link href="/">Сбросить фильтры</Link>}
        </p>
      </div>
      {games.length > 0 && <Shelves games={games} />}
    </>
  );
}
