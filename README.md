# Библиотека настольных игр клуба

Сервис для клуба, который даёт участникам настольные игры домой. Участник видит, какие игры есть и какие
можно взять сейчас. Дежурный выдаёт и принимает коробки, проверяет комплект и знает, у кого каждая игра.

Сайт: https://boardgame-library-five.vercel.app. На странице входа есть кнопка «Войти в демо», данные вымышленные.

## Возможности

- Каталог без входа: поиск, число игроков, категория, фильтр «есть на полке», ближайшая дата возврата.
- Выдача экземпляра участнику и продление.
- Приём возврата по списку деталей. Неполная коробка уходит на проверку, а не на полку.
- Список игр на руках, просроченные сверху, и журнал всех выдач с поиском.
- Участники, игры, комплекты и экземпляры: добавление, изменение, проверка, списание.

## Правила клуба

- Срок 7 или 14 дней, день срока включительно. «Сегодня» считается по Москве.
- На руках у участника не больше 3 игр. С просрочкой или закрытой выдачей новую игру не дадут.
- Продлить можно один раз на 7 дней, пока срок не прошёл.
- Недостача, повреждение и утеря требуют комментария.
- Возврат принимают всегда.

Полностью правила и граничные случаи описаны в [docs/PRD.md](docs/PRD.md).

## Запуск на своём компьютере

Нужны Node.js 24 и Docker.

```bash
npm ci

docker run -d --name boardgame-pg -p 127.0.0.1:55432:5432 \
  -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=dev postgres:17-alpine

export DATABASE_URL=postgres://postgres:dev@127.0.0.1:55432/dev
export DATABASE_URL_UNPOOLED=$DATABASE_URL
export STAFF_PASSWORD=любой-пароль
export SESSION_SECRET=$(openssl rand -hex 32)
export DEMO_MODE=1

npm run db:migrate
npm run db:seed
npm run dev
```

Откройте http://localhost:3000. Демо-данные заполняются только при `DEMO_MODE=1` и только в пустую базу.
Для настоящего клуба `DEMO_MODE` не задавайте: тогда войти можно только по паролю. Все переменные описаны в
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Проверки

Тесты идут на настоящем PostgreSQL и запускаются только на базе с именем `test`:

```bash
docker exec boardgame-pg createdb -U postgres test
DATABASE_URL=postgres://postgres:dev@127.0.0.1:55432/test \
DATABASE_URL_UNPOOLED=postgres://postgres:dev@127.0.0.1:55432/test npm test

npm run lint
npm run typecheck
npm run build
```

## Устройство

Next.js (App Router), PostgreSQL, запросы на чистом SQL через `pg`, без ORM и библиотек интерфейса.

- `app/` страницы и серверные действия
- `components/` части интерфейса
- `lib/` правила клуба и запросы
- `db/migrations/` схема базы, `scripts/` миграции и демо-данные
- `tests/` проверка правил

Подробнее: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
