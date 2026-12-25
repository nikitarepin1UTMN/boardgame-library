import type { Loan } from "@/lib/types";
import { formatDate, formatStamp } from "./format";

/** Срок возврата штампом, как на библиотечном листке. Каждый оттиск чуть повёрнут */
export function Stamp({ loan }: { loan: Pick<Loan, "id" | "dueOn" | "overdue"> }) {
  return (
    <time
      className="stamp"
      dateTime={loan.dueOn}
      title={formatDate(loan.dueOn)}
      data-overdue={loan.overdue || undefined}
      style={{ rotate: `${[-3, 1.5, -1, 2.5, -2][loan.id % 5]}deg` }}
    >
      {formatStamp(loan.dueOn)}
    </time>
  );
}
