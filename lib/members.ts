import "server-only";
import type { MemberInput, MemberSummary, Result } from "./types";

export async function listMembers(q?: string): Promise<MemberSummary[]> {
  throw new Error(`Не реализовано: listMembers ${q}`);
}

export async function getMember(id: number): Promise<MemberSummary | null> {
  throw new Error(`Не реализовано: getMember ${id}`);
}

export async function createMember(input: MemberInput): Promise<Result<{ id: number }>> {
  throw new Error(`Не реализовано: createMember ${input.cardNo}`);
}

export async function updateMember(id: number, input: MemberInput): Promise<Result> {
  throw new Error(`Не реализовано: updateMember ${id} ${input.cardNo}`);
}

export async function setMemberBlocked(id: number, blocked: boolean): Promise<Result> {
  throw new Error(`Не реализовано: setMemberBlocked ${id} ${blocked}`);
}
