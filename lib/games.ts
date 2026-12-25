import "server-only";
import type { GameDetails, GameInput, GameSummary, Result } from "./types";

export async function listGames(
  f: { q?: string; players?: number; available?: boolean; category?: string } = {},
): Promise<GameSummary[]> {
  throw new Error(`Не реализовано: listGames ${JSON.stringify(f)}`);
}

export async function getGame(id: number): Promise<GameDetails | null> {
  throw new Error(`Не реализовано: getGame ${id}`);
}

export async function createGame(input: GameInput): Promise<Result<{ id: number }>> {
  throw new Error(`Не реализовано: createGame ${input.title}`);
}

export async function updateGame(id: number, input: GameInput): Promise<Result> {
  throw new Error(`Не реализовано: updateGame ${id} ${input.title}`);
}
