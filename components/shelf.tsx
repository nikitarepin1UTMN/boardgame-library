import Link from "next/link";
import type { CSSProperties } from "react";
import type { GameSummary } from "@/lib/types";
import { formatDate, minutes, players } from "./format";
import { LinkPending } from "./link-pending";
import styles from "./shelf.module.css";

function availability(game: GameSummary) {
  if (game.copiesAvailable > 0) return ["На полке", `${game.copiesAvailable} из ${game.copiesTotal}`];
  if (game.nextDueOn) return ["Вернётся", formatDate(game.nextDueOn)];
  return game.copiesTotal === 0 ? ["Нет", "экземпляров"] : ["Сейчас нет", "на полке"];
}

/** Торец коробки. В стопке это ссылка, на странице игры просто заголовок */
export function Box({ game, heading = false }: { game: GameSummary; heading?: boolean }) {
  const length = Math.min(game.minutes, 240);
  const style = {
    "--thickness": `${62 + length / 2}px`,
    "--title-size": heading ? undefined : `${1.1875 + length / 400}rem`,
    // Настоящие коробки в стопке разного размера и лежат неровно
    ...(!heading && {
      "--width": `${[100, 95, 98, 92][game.id % 4]}%`,
      "--shift": `${[0, 3, 1, 5][game.id % 4]}%`,
    }),
  } as CSSProperties;
  const className = `${styles.box} ${heading ? styles.heading : ""} ${styles[game.category]} ${game.copiesAvailable > 0 ? "" : styles.gone}`;
  const [status, detail] = availability(game);
  const Title = heading ? "h1" : "span";
  const content = (
    <>
      <span className={styles.info}>
        <Title className={styles.title}>{game.title}</Title>
        <span className={styles.facts}>
          {players(game)}, {minutes(game.minutes)}
        </span>
      </span>
      <span className={styles.sticker}>
        {status} <span className={styles.detail}>{detail}</span>
      </span>
    </>
  );
  return heading ? (
    <div className={className} style={style}>
      {content}
    </div>
  ) : (
    <Link href={`/games/${game.id}`} className={className} style={style}>
      {content}
      <LinkPending />
    </Link>
  );
}

const STACK = 3;

export function Shelves({ games }: { games: GameSummary[] }) {
  const stacks = Array.from({ length: Math.ceil(games.length / STACK) }, (_, i) =>
    // Пустые места наверху стопки: коробка не может лежать на пустоте
    games
      .slice(i * STACK, (i + 1) * STACK)
      .sort((a, b) => Number(a.copiesAvailable > 0) - Number(b.copiesAvailable > 0)),
  );
  return (
    <div className={styles.shelves}>
      <ul className={`wrap ${styles.grid}`}>
        {stacks.map((stack) => (
          <li key={stack[0].id} className={styles.stack}>
            <ul>
              {stack.map((game) => (
                <li key={game.id}>
                  <Box game={game} />
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}
