import { beforeEach, describe, expect, it } from "vitest";
import { createGame, getGame, listGames, updateGame } from "@/lib/games";
import type { GameInput } from "@/lib/types";
import { addCopy, addGame, addLoan, clearDatabase, clubDate, data, gameInput, refusal } from "./helpers";

beforeEach(clearDatabase);

const titles = async (f: Parameters<typeof listGames>[0]) => (await listGames(f)).map((g) => g.title);

describe("каталог", () => {
  it("ищет без учёта регистра, % и _ ищет буквально", async () => {
    await addGame("Каркассон");
    await addGame("100% удачи");
    await addGame("Код_имя");
    expect(await titles({ q: "КАРК" })).toEqual(["Каркассон"]);
    expect(await titles({ q: "%" })).toEqual(["100% удачи"]);
    expect(await titles({ q: "_" })).toEqual(["Код_имя"]);
    expect(await titles({ q: "\\" })).toEqual([]);
    expect(await titles({ q: " " })).toHaveLength(3);
  });

  it("фильтрует по игрокам, категории и наличию", async () => {
    const { id } = data(await createGame(gameInput({ title: "Дуэль", category: "duel", playersMin: 2, playersMax: 2 })));
    data(await createGame(gameInput({ title: "Толпа", category: "party", playersMin: 4, playersMax: 8 })));
    await addCopy(id);
    expect(await titles({ players: 2 })).toEqual(["Дуэль"]);
    expect(await titles({ players: 8 })).toEqual(["Толпа"]);
    expect(await titles({ players: 3 })).toEqual([]);
    expect(await titles({ category: "party" })).toEqual(["Толпа"]);
    expect(await titles({ available: true })).toEqual(["Дуэль"]);
    expect(await titles({ players: 3_000_000_000 })).toHaveLength(2);
  });

  it("считает экземпляры без списанных и утерянных", async () => {
    const gameId = await addGame();
    for (const status of ["ready", "service", "lost", "retired"]) await addCopy(gameId, status);
    expect((await listGames())[0]).toMatchObject({ copiesTotal: 2, copiesAvailable: 1, nextDueOn: null });
    expect((await getGame(gameId))?.copies.map((c) => c.state)).toEqual(["available", "service"]);
  });

  it("ближайший срок виден, только если на полке пусто, и просроченный не считается", async () => {
    const gameId = await addGame();
    await addLoan({ copyId: await addCopy(gameId), daysLeft: -2 });
    expect((await listGames())[0].nextDueOn).toBeNull();
    await addLoan({ copyId: await addCopy(gameId), daysLeft: 6 });
    await addLoan({ copyId: await addCopy(gameId), daysLeft: 3 });
    expect((await listGames())[0]).toMatchObject({ copiesAvailable: 0, nextDueOn: await clubDate(3) });
    await addCopy(gameId);
    expect((await listGames())[0]).toMatchObject({ copiesAvailable: 1, nextDueOn: null });
  });

  it("не отдаёт данные участников", async () => {
    const gameId = await addGame();
    await addLoan({ copyId: await addCopy(gameId) });
    const game = await getGame(gameId);
    expect(Object.keys(game!.copies[0]).sort()).toEqual(["dueOn", "id", "inventoryNo", "state"]);
    expect(JSON.stringify([game, await listGames()])).not.toMatch(/Участник|secret_contact|member/i);
  });

  it("неизвестная игра", async () => {
    for (const id of [999, 0, NaN, 3_000_000_000]) expect(await getGame(id)).toBeNull();
  });
});

describe("изменение игры", () => {
  it("меняет комплект целиком и сохраняет порядок", async () => {
    const { id } = data(await createGame(gameInput()));
    const parts = [
      { name: "Поле", quantity: 1 },
      { name: "Кубики", quantity: 2 },
      { name: "Азбука", quantity: 3 },
    ];
    data(await updateGame(id, gameInput({ title: "Новая", parts })));
    expect(await getGame(id)).toMatchObject({ title: "Новая", parts });
  });

  it("при занятом названии ничего не меняет", async () => {
    await addGame("Катан");
    const { id } = data(await createGame(gameInput({ title: "Азул" })));
    expect(refusal(await createGame(gameInput({ title: "катан" }))).field).toBe("title");
    expect(refusal(await updateGame(id, gameInput({ title: "КАТАН", parts: [] }))).field).toBe("title");
    expect(await getGame(id)).toMatchObject({ title: "Азул", parts: [{ name: "Карты", quantity: 10 }] });
  });

  it.each<[string, Partial<GameInput>]>([
    ["title", { title: "  " }],
    ["title", { title: "я".repeat(121) }],
    ["category", { category: "toString" }],
    ["description", { description: "я".repeat(2001) }],
    ["playersMin", { playersMin: 0 }],
    ["playersMax", { playersMax: 100 }],
    ["playersMax", { playersMin: 4, playersMax: 3 }],
    ["minutes", { minutes: 1441 }],
    ["minutes", { minutes: NaN }],
    ["ageMin", { ageMin: 1.5 }],
    ["parts", { parts: [{ name: "", quantity: 1 }] }],
    ["parts", { parts: [{ name: "Карты", quantity: 0 }] }],
    ["parts", { parts: [{ name: "я".repeat(81), quantity: 1 }] }],
    ["parts", { parts: Array.from({ length: 51 }, () => ({ name: "Карта", quantity: 1 })) }],
  ])("отклоняет неверное поле %s: %j", async (field, change) => {
    expect(refusal(await createGame(gameInput(change))).field).toBe(field);
  });

  it("неизвестную игру не меняет", async () => {
    expect((await updateGame(999, gameInput())).ok).toBe(false);
    expect((await updateGame(3_000_000_000, gameInput())).ok).toBe(false);
  });
});
