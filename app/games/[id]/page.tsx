import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { CopyStateLabel } from "@/components/copy-state";
import { age, formatDate, minutes, players } from "@/components/format";
import { toId } from "@/components/params";
import { Box } from "@/components/shelf";
import shelf from "@/components/shelf.module.css";
import { getGame } from "@/lib/games";
import { CATEGORY_LABELS } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

const loadGame = cache(getGame);

async function load({ params }: Props) {
  const id = toId((await params).id);
  return (id && (await loadGame(id))) || notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const game = await load(props);
  return { title: game.title, description: game.description || undefined };
}

export default async function GamePage(props: Props) {
  const game = await load(props);
  // Списанные и утерянные экземпляры в счёт на полке не входят, участнику они не нужны
  const copies = game.copies.filter((copy) => copy.state !== "retired" && copy.state !== "lost");

  return (
    <>
      <p className="wrap">
        <Link href="/" className="back">
          Весь каталог
        </Link>
      </p>
      <div className={shelf.shelves}>
        <div className="wrap">
          <div className={shelf.stack}>
            <Box game={game} heading />
          </div>
        </div>
      </div>
      <div className="wrap game">
        <section className="game-about">
          {game.description && <p>{game.description}</p>}
          <dl className="facts">
            <div>
              <dt>Категория</dt>
              <dd>{CATEGORY_LABELS[game.category]}</dd>
            </div>
            <div>
              <dt>Игроки</dt>
              <dd>{players(game)}</dd>
            </div>
            <div>
              <dt>Партия</dt>
              <dd>{minutes(game.minutes)}</dd>
            </div>
            <div>
              <dt>Возраст</dt>
              <dd>{age(game.ageMin)}</dd>
            </div>
          </dl>
        </section>
        <section>
          <h2>Экземпляры</h2>
          {copies.length === 0 ? (
            <p>В клубе сейчас нет ни одного экземпляра этой игры.</p>
          ) : (
            <ul className="lines">
              {copies.map((copy) => (
                <li key={copy.id}>
                  <span>{copy.inventoryNo}</span>
                  <span>
                    <CopyStateLabel state={copy.state} />
                    {copy.dueOn && (
                      <>
                        , {copy.state === "overdue" ? "ждали" : "вернётся"} {formatDate(copy.dueOn)}
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2>Что в коробке</h2>
          {game.parts.length === 0 ? (
            <p>Список деталей пока не заполнен.</p>
          ) : (
            <ul className="lines">
              {game.parts.map((part, index) => (
                <li key={index}>
                  <span>{part.name}</span>
                  <span className="nowrap">{part.quantity} шт.</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
