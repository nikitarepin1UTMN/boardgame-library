import { CLUB_TIME_ZONE, type GamePart, type GameSummary, type Loan } from "@/lib/types";

const rules = new Intl.PluralRules("ru");

/** plural(3, "игра", "игры", "игр") → «3 игры» */
export function plural(n: number, one: string, few: string, many: string) {
  const form = rules.select(n);
  return `${n} ${form === "one" ? one : form === "few" ? few : many}`;
}

const clubDay = new Intl.DateTimeFormat("en-CA", { timeZone: CLUB_TIME_ZONE });

/** Дата YYYY-MM-DD словами: «8 января». Год нужен, только если до даты больше полугода */
export function formatDate(day: string) {
  const near = Math.abs(Date.parse(day) - Date.now()) < 180 * 24 * 60 * 60 * 1000;
  return new Intl.DateTimeFormat("ru", {
    day: "numeric",
    month: "long",
    year: near ? undefined : "numeric",
    timeZone: "UTC",
  })
    .format(new Date(`${day}T00:00:00Z`))
    .replace(" г.", "");
}

/** Коротко, для штампа: «8 янв» */
export function formatStamp(day: string) {
  return new Intl.DateTimeFormat("ru", { day: "numeric", month: "short", timeZone: "UTC" })
    .format(new Date(`${day}T00:00:00Z`))
    .replace(".", "");
}

export function formatMoment(iso: string) {
  return formatDate(clubDay.format(new Date(iso)));
}

export function players(g: Pick<GameSummary, "playersMin" | "playersMax">) {
  if (g.playersMin === g.playersMax) return plural(g.playersMin, "игрок", "игрока", "игроков");
  return `${g.playersMin}–${plural(g.playersMax, "игрок", "игрока", "игроков")}`;
}

export function minutes(n: number) {
  return plural(n, "минута", "минуты", "минут");
}

export function age(n: number) {
  return n === 0 ? "для любого возраста" : `от ${plural(n, "года", "лет", "лет")}`;
}

export function dueText({ daysLeft }: Pick<Loan, "daysLeft">) {
  if (daysLeft < 0) return `Просрочена на ${plural(-daysLeft, "день", "дня", "дней")}`;
  if (daysLeft === 0) return "Вернуть сегодня";
  if (daysLeft === 1) return "Вернуть завтра";
  return `Осталось ${plural(daysLeft, "день", "дня", "дней")}`;
}

export function partsText(parts: GamePart[]) {
  return `Не хватает: ${parts.map((part) => `${part.name} (${part.quantity} шт.)`).join(", ")}`;
}
