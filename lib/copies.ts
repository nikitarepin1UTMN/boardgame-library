import "server-only";
import type { CopyState, Result, StaffCopy } from "./types";

export async function listCopies(f: { gameId?: number; state?: CopyState } = {}): Promise<StaffCopy[]> {
  throw new Error(`Не реализовано: listCopies ${JSON.stringify(f)}`);
}

export async function createCopy(input: { gameId: number; inventoryNo: string }): Promise<Result<{ id: number }>> {
  throw new Error(`Не реализовано: createCopy ${input.inventoryNo}`);
}

export async function sendCopyToService(id: number, note: string): Promise<Result> {
  throw new Error(`Не реализовано: sendCopyToService ${id} ${note}`);
}

export async function restoreCopy(id: number): Promise<Result> {
  throw new Error(`Не реализовано: restoreCopy ${id}`);
}

export async function retireCopy(id: number): Promise<Result> {
  throw new Error(`Не реализовано: retireCopy ${id}`);
}
