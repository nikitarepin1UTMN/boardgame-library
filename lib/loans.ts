import "server-only";
import type { DeskStats, GamePart, Loan, Outcome, Result } from "./types";

export async function listOpenLoans(f: { memberId?: number } = {}): Promise<Loan[]> {
  throw new Error(`Не реализовано: listOpenLoans ${JSON.stringify(f)}`);
}

export async function listLoanHistory(
  f: { memberId?: number; copyId?: number; q?: string; page?: number } = {},
): Promise<{ loans: Loan[]; hasMore: boolean }> {
  throw new Error(`Не реализовано: listLoanHistory ${JSON.stringify(f)}`);
}

export async function getLoan(id: number): Promise<(Loan & { parts: GamePart[] }) | null> {
  throw new Error(`Не реализовано: getLoan ${id}`);
}

export async function getDeskStats(): Promise<DeskStats> {
  throw new Error("Не реализовано: getDeskStats");
}

export async function issueLoan(input: {
  copyId: number;
  memberId: number;
  days: number;
}): Promise<Result<{ loanId: number; dueOn: string }>> {
  throw new Error(`Не реализовано: issueLoan ${input.copyId}`);
}

export async function returnLoan(input: { loanId: number; outcome: Outcome; note: string }): Promise<Result> {
  throw new Error(`Не реализовано: returnLoan ${input.loanId}`);
}

export async function renewLoan(loanId: number): Promise<Result<{ dueOn: string }>> {
  throw new Error(`Не реализовано: renewLoan ${loanId}`);
}
