import { CLUB_TIME_ZONE, RENEWAL_DAYS } from "../lib/types";
import { lockedTransaction, runScript } from "./connect";
import { COPY_STATUS, GAMES, LOANS, MEMBERS } from "./seed-data";

async function main() {
  if (process.env.DEMO_MODE !== "1") {
    console.log("Демо-данные не нужны: DEMO_MODE не равен 1");
    return;
  }
  await runScript((client) =>
    lockedTransaction(client, async () => {
      const { rows } = await client.query(
        `SELECT EXISTS (SELECT 1 FROM games) OR EXISTS (SELECT 1 FROM copies)
             OR EXISTS (SELECT 1 FROM members) OR EXISTS (SELECT 1 FROM loans) AS filled`,
      );
      if (rows[0].filled) {
        console.log("Демо-данные не добавлены: в базе уже есть записи");
        return;
      }

      const copyIds = new Map<string, number>();
      for (const game of GAMES) {
        const inserted = await client.query(
          `INSERT INTO games (title, category, description, players_min, players_max, minutes, age_min)
           VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
          [game.title, game.category, game.description, ...game.players, game.minutes, game.ageMin],
        );
        const gameId: number = inserted.rows[0].id;
        for (const [position, [name, quantity]] of game.parts.entries()) {
          await client.query(
            "INSERT INTO game_parts (game_id, name, quantity, position) VALUES ($1, $2, $3, $4)",
            [gameId, name, quantity, position],
          );
        }
        for (const inventoryNo of game.copies) {
          const { status, note } = COPY_STATUS[inventoryNo] ?? { status: "ready", note: "" };
          const copy = await client.query(
            "INSERT INTO copies (game_id, inventory_no, status, note) VALUES ($1, $2, $3, $4) RETURNING id",
            [gameId, inventoryNo, status, note],
          );
          copyIds.set(inventoryNo, copy.rows[0].id);
        }
      }

      const memberIds = new Map<string, number>();
      for (const m of MEMBERS) {
        const member = await client.query(
          "INSERT INTO members (card_no, name, contact, blocked) VALUES ($1, $2, $3, $4) RETURNING id",
          [m.cardNo, m.name, m.contact, m.blocked ?? false],
        );
        memberIds.set(m.cardNo, member.rows[0].id);
      }

      // От старых к новым, чтобы номера выдач шли по времени
      for (const loan of [...LOANS].sort((a, b) => b.issued - a.issued)) {
        await client.query(
          `WITH club AS (SELECT (now() AT TIME ZONE $1)::date AS today)
           INSERT INTO loans (copy_id, member_id, issued_at, due_on, renewals, returned_at, outcome, return_note)
           SELECT $2, $3,
                  (today - $4::int + time '18:30') AT TIME ZONE $1,
                  today - $4::int + $5::int,
                  $6,
                  (today - $7::int + time '19:15') AT TIME ZONE $1,
                  $8, $9
           FROM club`,
          [
            CLUB_TIME_ZONE,
            copyIds.get(loan.copy),
            memberIds.get(loan.member),
            loan.issued,
            loan.term + (loan.renewed ? RENEWAL_DAYS : 0),
            loan.renewed ? 1 : 0,
            loan.returned ?? null,
            loan.outcome ?? null,
            loan.note ?? "",
          ],
        );
      }
      console.log(`Добавлены демо-данные: игр ${GAMES.length}, экземпляров ${copyIds.size}, участников ${MEMBERS.length}, выдач ${LOANS.length}`);
    }),
  );
}

void main();
