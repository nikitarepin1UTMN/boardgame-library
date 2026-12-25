export const LOAN_TERMS = [7, 14] as const;
export const DEFAULT_TERM = 14;
export const RENEWAL_DAYS = 7;
export const MAX_RENEWALS = 1;
export const MAX_OPEN_LOANS = 3;
export const CLUB_TIME_ZONE = "Europe/Moscow";

export type Category = "strategy" | "family" | "party" | "coop" | "duel";
export const CATEGORY_LABELS: Record<Category, string> = {
  strategy: "Стратегия",
  family: "Семейная",
  party: "Для компании",
  coop: "Кооператив",
  duel: "На двоих",
};

/** Состояние экземпляра с учётом открытой выдачи, см. docs/PRD.md */
export type CopyState = "retired" | "lost" | "service" | "overdue" | "loaned" | "available";
export const COPY_STATE_LABELS: Record<CopyState, string> = {
  retired: "Списан",
  lost: "Утерян",
  service: "На проверке",
  overdue: "Просрочен",
  loaned: "На руках",
  available: "На полке",
};

export type Outcome = "complete" | "incomplete" | "lost";
export const OUTCOME_LABELS: Record<Outcome, string> = {
  complete: "Всё на месте",
  incomplete: "Есть недостача или повреждение",
  lost: "Игра утеряна",
};

/** Все даты без времени: строка YYYY-MM-DD. Моменты времени: ISO-строка. */
export type Result<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; field?: string };

export interface GamePart { name: string; quantity: number }

export interface GameSummary {
  id: number;
  title: string;
  category: Category;
  playersMin: number;
  playersMax: number;
  minutes: number;
  ageMin: number;
  /** Экземпляры без списанных и утерянных */
  copiesTotal: number;
  copiesAvailable: number;
  /** Ближайший непросроченный срок возврата, если на полке ничего нет */
  nextDueOn: string | null;
}

/** Публичные данные: без имён участников */
export interface PublicCopy { id: number; inventoryNo: string; state: CopyState; dueOn: string | null }
export interface GameDetails extends GameSummary {
  description: string;
  parts: GamePart[];
  copies: PublicCopy[];
}

/** Для дежурного */
export interface StaffCopy extends PublicCopy {
  gameId: number;
  gameTitle: string;
  note: string;
  loanId: number | null;
  memberId: number | null;
  memberName: string | null;
}

export interface Member { id: number; cardNo: string; name: string; contact: string; blocked: boolean }
export interface MemberSummary extends Member { openLoans: number; overdueLoans: number }

export interface Loan {
  id: number;
  copyId: number;
  inventoryNo: string;
  gameId: number;
  gameTitle: string;
  memberId: number;
  memberName: string;
  memberCardNo: string;
  issuedAt: string;
  dueOn: string;
  renewals: number;
  returnedAt: string | null;
  outcome: Outcome | null;
  returnNote: string;
  overdue: boolean;
  /** Дней до срока; отрицательное число значит просрочку */
  daysLeft: number;
  canRenew: boolean;
}

export interface DeskStats { onLoan: number; overdue: number; inService: number; available: number }

export interface GameInput {
  title: string;
  category: string;
  description: string;
  playersMin: number;
  playersMax: number;
  minutes: number;
  ageMin: number;
  parts: GamePart[];
}
export interface MemberInput { cardNo: string; name: string; contact: string }
