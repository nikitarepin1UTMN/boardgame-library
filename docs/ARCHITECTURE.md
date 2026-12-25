# Устройство

Next.js (App Router) на Vercel, PostgreSQL в Neon, запросы через `pg` на чистом SQL.

- `app/` страницы и серверные действия. Действие проверяет вход, разбирает форму и зовёт функцию из `lib/`.
- `lib/` правила и запросы. Правила клуба живут только здесь и в ограничениях базы.
- `db/migrations/` SQL-миграции по порядку номеров.
- `scripts/` запуск миграций и демо-данные.
- `tests/` проверка правил на настоящем PostgreSQL.

## Функции `lib/`

Чтение:

```ts
// lib/games.ts
listGames(f?: { q?: string; players?: number; available?: boolean; category?: string }): Promise<GameSummary[]>
getGame(id: number): Promise<GameDetails | null>
// lib/copies.ts
listCopies(f?: { gameId?: number; state?: CopyState }): Promise<StaffCopy[]>
// lib/members.ts
listMembers(q?: string): Promise<MemberSummary[]>
getMember(id: number): Promise<MemberSummary | null>
// lib/loans.ts
listOpenLoans(f?: { memberId?: number }): Promise<Loan[]>   // просроченные и ближайшие сверху
listLoanHistory(f?: { memberId?: number; copyId?: number; q?: string; page?: number }): Promise<{ loans: Loan[]; hasMore: boolean }>  // 50 на страницу
getLoan(id: number): Promise<(Loan & { parts: GamePart[] }) | null>
getDeskStats(): Promise<DeskStats>
```

Изменение:

```ts
issueLoan({ copyId, memberId, days }): Promise<Result<{ loanId: number; dueOn: string }>>
returnLoan({ loanId, outcome, note }): Promise<Result>
renewLoan(loanId): Promise<Result<{ dueOn: string }>>
createGame(input): Promise<Result<{ id: number }>>      updateGame(id, input): Promise<Result>
createCopy({ gameId, inventoryNo }): Promise<Result<{ id: number }>>
sendCopyToService(id, note): Promise<Result>
restoreCopy(id): Promise<Result>                         retireCopy(id): Promise<Result>
createMember(input): Promise<Result<{ id: number }>>    updateMember(id, input): Promise<Result>
setMemberBlocked(id, blocked): Promise<Result>
```

Вход (`lib/auth.ts`):

```ts
login(password: string): Promise<boolean>   // ставит подписанную httpOnly-куку на 12 часов
logout(): Promise<void>
isStaff(): Promise<boolean>
requireStaff(): Promise<void>                // без входа отправляет на /login
isDemo(): boolean                            // DEMO_MODE === "1"
loginDemo(): Promise<boolean>                // вход без пароля, только в демо
```

Ожидаемые отказы возвращаются как `{ ok: false, error }` с готовым русским текстом.
Исключение означает настоящий сбой.

## Одновременная работа

Выдача идёт в транзакции: блокируется строка участника, затем строка экземпляра
(`FOR UPDATE`), после этого проверяются правила. Возврат и продление блокируют выдачу,
затем экземпляр. Последняя защита: уникальный индекс на открытую выдачу экземпляра.

## Переменные окружения

| Имя | Зачем |
|---|---|
| `DATABASE_URL` | Подключение к PostgreSQL |
| `DATABASE_URL_UNPOOLED` | Прямое подключение для миграций, если есть |
| `STAFF_PASSWORD` | Пароль дежурного |
| `SESSION_SECRET` | Подпись куки, от 32 символов |
| `DEMO_MODE` | `1` включает демо-вход |

Сборка на Vercel применяет миграции и заполняет базу демо-данными, только если она пустая
и включён `DEMO_MODE`.
