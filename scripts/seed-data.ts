import type { Category, Outcome } from "../lib/types";

interface SeedGame {
  title: string;
  category: Category;
  players: [min: number, max: number];
  minutes: number;
  ageMin: number;
  description: string;
  parts: [name: string, quantity: number][];
  /** Инвентарные номера коробок */
  copies: string[];
}

export const GAMES: SeedGame[] = [
  {
    title: "Катан",
    category: "strategy",
    players: [3, 4],
    minutes: 75,
    ageMin: 10,
    description:
      "Поселенцы осваивают остров: собирают ресурсы, меняются ими и строят дороги и города. Без торговли с соседями победить почти невозможно.",
    parts: [
      ["Шестиугольники местности", 19],
      ["Карты ресурсов", 95],
      ["Карты развития", 25],
      ["Жетоны с числами", 18],
      ["Кубики", 2],
      ["Фишка разбойника", 1],
    ],
    copies: ["НИ-001", "НИ-002"],
  },
  {
    title: "Покорение Марса",
    category: "strategy",
    players: [1, 5],
    minutes: 120,
    ageMin: 12,
    description:
      "Корпорации делают Марс пригодным для жизни: поднимают температуру, создают океаны и сажают леса. Каждая партия складывается из сотен разных проектов.",
    parts: [
      ["Игровое поле", 1],
      ["Планшеты игроков", 5],
      ["Карты проектов", 208],
      ["Карты корпораций", 17],
      ["Тайлы океанов", 9],
    ],
    copies: ["НИ-003"],
  },
  {
    title: "Крылья",
    category: "strategy",
    players: [1, 5],
    minutes: 70,
    ageMin: 10,
    description:
      "Игроки заселяют заповедник птицами, у каждой из которых своё полезное свойство. Спокойная игра о том, как собрать слаженную цепочку действий.",
    parts: [
      ["Карты птиц", 170],
      ["Карты бонусов", 26],
      ["Планшеты игроков", 5],
      ["Кубики корма", 5],
      ["Фишки яиц", 75],
      ["Жетоны корма", 103],
    ],
    copies: ["НИ-004"],
  },
  {
    title: "Каркассон",
    category: "family",
    players: [2, 5],
    minutes: 45,
    ageMin: 7,
    description:
      "Из квадратов местности постепенно вырастают города, дороги и монастыри. Важно вовремя поставить своего подданного и вовремя его вернуть.",
    parts: [
      ["Квадраты местности", 72],
      ["Фишки подданных", 40],
      ["Поле для подсчёта очков", 1],
    ],
    copies: ["НИ-005", "НИ-006"],
  },
  {
    title: "Билет на поезд: Европа",
    category: "family",
    players: [2, 5],
    minutes: 60,
    ageMin: 8,
    description:
      "Игроки собирают карты вагонов и прокладывают маршруты между городами Европы. Правила объясняются за несколько минут, а за нужный перегон придётся побороться.",
    parts: [
      ["Игровое поле", 1],
      ["Пластиковые вагоны", 240],
      ["Вокзалы", 15],
      ["Карты вагонов", 110],
      ["Карты маршрутов", 46],
    ],
    copies: ["НИ-007", "НИ-008"],
  },
  {
    title: "Азул",
    category: "family",
    players: [2, 4],
    minutes: 45,
    ageMin: 8,
    description:
      "Мастера выкладывают мозаику на стене дворца, выбирая плитки из общих запасов. Лишние плитки разбиваются и отнимают очки.",
    parts: [
      ["Плитки", 100],
      ["Планшеты игроков", 4],
      ["Диски фабрик", 9],
      ["Маркеры счёта", 4],
      ["Мешок", 1],
    ],
    copies: ["НИ-009", "НИ-010"],
  },
  {
    title: "Диксит",
    category: "party",
    players: [3, 6],
    minutes: 30,
    ageMin: 8,
    description:
      "Ведущий придумывает ассоциацию к своей картинке, остальные подбирают похожие. Хорошая загадка не должна быть ни слишком простой, ни слишком сложной.",
    parts: [
      ["Карты с иллюстрациями", 84],
      ["Фишки кроликов", 6],
      ["Жетоны голосования", 36],
      ["Поле для подсчёта очков", 1],
    ],
    copies: ["НИ-011", "НИ-012"],
  },
  {
    title: "Кодовые имена",
    category: "party",
    players: [2, 8],
    minutes: 15,
    ageMin: 10,
    description:
      "Две команды ищут своих агентов по подсказкам из одного слова. Капитану нужно связать несколько слов сразу и не вывести игроков на убийцу.",
    parts: [
      ["Карты со словами", 200],
      ["Карты-ключи", 40],
      ["Карты агентов", 25],
      ["Подставка для ключа", 1],
      ["Песочные часы", 1],
    ],
    copies: ["НИ-013", "НИ-014"],
  },
  {
    title: "Доббль",
    category: "party",
    players: [2, 8],
    minutes: 15,
    ageMin: 6,
    description:
      "На любых двух карточках совпадает ровно один рисунок, и его нужно назвать первым. Быстрая игра на внимание для любого возраста.",
    parts: [
      ["Круглые карты", 55],
      ["Жестяная коробка", 1],
      ["Правила", 1],
    ],
    copies: ["НИ-015"],
  },
  {
    title: "Взрывные котята",
    category: "party",
    players: [2, 5],
    minutes: 15,
    ageMin: 7,
    description:
      "Игроки по очереди тянут карты и стараются не вытащить взрывного котёнка. Остальные карты помогают подсмотреть колоду, пропустить ход или подставить соседа.",
    parts: [
      ["Карты «Взрывной котёнок»", 4],
      ["Карты «Обезвредь»", 6],
      ["Остальные карты", 46],
    ],
    copies: ["НИ-016"],
  },
  {
    title: "Пандемия",
    category: "coop",
    players: [2, 4],
    minutes: 45,
    ageMin: 8,
    description:
      "Команда врачей ездит по миру, сдерживает вспышки четырёх болезней и ищет лекарства. Все выигрывают или проигрывают вместе.",
    parts: [
      ["Игровое поле", 1],
      ["Карты ролей", 7],
      ["Кубики болезней", 96],
      ["Исследовательские станции", 6],
      ["Карты игроков", 59],
      ["Карты заражения", 48],
    ],
    copies: ["НИ-017", "НИ-018"],
  },
  {
    title: "Запретный остров",
    category: "coop",
    players: [2, 4],
    minutes: 30,
    ageMin: 10,
    description:
      "Искатели приключений собирают четыре сокровища, пока остров уходит под воду. Нужно успеть улететь всем вместе.",
    parts: [
      ["Тайлы острова", 24],
      ["Карты", 58],
      ["Фигурки сокровищ", 4],
      ["Фишки игроков", 6],
      ["Шкала уровня воды", 1],
    ],
    copies: ["НИ-019"],
  },
  {
    title: "7 чудес: Дуэль",
    category: "duel",
    players: [2, 2],
    minutes: 30,
    ageMin: 10,
    description:
      "Два правителя развивают свои города на протяжении трёх эпох. Победить можно по очкам, военной силой или научным превосходством.",
    parts: [
      ["Карты эпох и гильдий", 73],
      ["Карты чудес", 12],
      ["Жетоны прогресса", 10],
      ["Монеты", 31],
      ["Игровое поле", 1],
      ["Фишка конфликта", 1],
    ],
    copies: ["НИ-020"],
  },
  {
    title: "Пэчворк",
    category: "duel",
    players: [2, 2],
    minutes: 30,
    ageMin: 8,
    description:
      "Два игрока шьют лоскутные одеяла и расплачиваются за ткань пуговицами и временем. Чем меньше дыр в одеяле, тем лучше счёт.",
    parts: [
      ["Лоскуты", 33],
      ["Планшеты игроков", 2],
      ["Пуговицы", 50],
      ["Поле времени", 1],
      ["Фишки времени", 2],
    ],
    copies: ["НИ-021"],
  },
];

interface SeedMember {
  cardNo: string;
  name: string;
  contact: string;
  blocked?: boolean;
}

export const MEMBERS: SeedMember[] = [
  { cardNo: "Б-001", name: "Алина Воронцова", contact: "@demo_alina" },
  { cardNo: "Б-002", name: "Тимур Галиев", contact: "@demo_timur" },
  { cardNo: "Б-003", name: "Марк Лебединский", contact: "@demo_mark" },
  { cardNo: "Б-004", name: "Дарья Синицына", contact: "@demo_darya" },
  { cardNo: "Б-005", name: "Олег Пахомов", contact: "@demo_oleg" },
  { cardNo: "Б-006", name: "Вера Кузьмина", contact: "@demo_vera" },
  { cardNo: "Б-007", name: "Роман Чистяков", contact: "@demo_roman", blocked: true },
  { cardNo: "Б-008", name: "Софья Миронова", contact: "@demo_sofya" },
  { cardNo: "Б-009", name: "Илья Громов", contact: "@demo_ilya" },
  { cardNo: "Б-010", name: "Ксения Белова", contact: "@demo_ksenia" },
];

interface SeedLoan {
  copy: string;
  member: string;
  /** Сколько дней назад выдали */
  issued: number;
  term: 7 | 14;
  renewed?: boolean;
  /** Сколько дней назад вернули; без него игра на руках */
  returned?: number;
  outcome?: Outcome;
  note?: string;
}

export const LOANS: SeedLoan[] = [
  // Просрочены
  { copy: "НИ-001", member: "Б-001", issued: 23, term: 14 },
  { copy: "НИ-007", member: "Б-002", issued: 11, term: 7 },
  { copy: "НИ-017", member: "Б-003", issued: 15, term: 14 },
  // На руках: у Дарьи три игры, это предел
  { copy: "НИ-005", member: "Б-004", issued: 9, term: 14 },
  { copy: "НИ-009", member: "Б-004", issued: 5, term: 7 },
  { copy: "НИ-020", member: "Б-004", issued: 2, term: 14 },
  { copy: "НИ-003", member: "Б-005", issued: 16, term: 14, renewed: true },
  { copy: "НИ-013", member: "Б-006", issued: 1, term: 7 },
  // Закрыты
  { copy: "НИ-001", member: "Б-008", issued: 60, term: 14, returned: 48, outcome: "complete" },
  { copy: "НИ-005", member: "Б-001", issued: 55, term: 14, returned: 43, outcome: "complete" },
  { copy: "НИ-016", member: "Б-007", issued: 52, term: 14, returned: 30, outcome: "lost", note: "Забыли в поезде, найти не удалось" },
  { copy: "НИ-011", member: "Б-009", issued: 47, term: 7, returned: 41, outcome: "complete" },
  { copy: "НИ-017", member: "Б-006", issued: 44, term: 14, renewed: true, returned: 25, outcome: "complete" },
  { copy: "НИ-008", member: "Б-010", issued: 40, term: 14, returned: 27, outcome: "incomplete", note: "Не хватало двух красных вагонов" },
  { copy: "НИ-013", member: "Б-002", issued: 36, term: 7, returned: 27, outcome: "complete", note: "Вернули на два дня позже" },
  { copy: "НИ-021", member: "Б-005", issued: 33, term: 7, returned: 28, outcome: "complete" },
  { copy: "НИ-004", member: "Б-008", issued: 30, term: 14, returned: 17, outcome: "complete" },
  { copy: "НИ-019", member: "Б-009", issued: 26, term: 14, returned: 13, outcome: "complete" },
  { copy: "НИ-012", member: "Б-010", issued: 20, term: 7, returned: 14, outcome: "incomplete", note: "Нет трёх жетонов голосования, порвана одна карта" },
  { copy: "НИ-006", member: "Б-009", issued: 10, term: 7, returned: 4, outcome: "complete" },
];

/** Состояние коробок после всей истории; остальные готовы к выдаче */
export const COPY_STATUS: Record<string, { status: "service" | "lost"; note: string }> = {
  "НИ-012": { status: "service", note: "Нет трёх жетонов голосования, порвана одна карта" },
  "НИ-010": { status: "service", note: "Порвался мешок для плиток, нужно зашить" },
  "НИ-016": { status: "lost", note: "Забыли в поезде, найти не удалось" },
};
