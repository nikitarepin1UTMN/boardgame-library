import Link from "next/link";
import { OUTCOME_LABELS, type Loan } from "@/lib/types";
import { formatDate, formatMoment } from "./format";

export function History({ loans, withMember = true }: { loans: Loan[]; withMember?: boolean }) {
  return (
    <table className="table">
      <thead>
        <tr>
          <th scope="col">Игра</th>
          {withMember && <th scope="col">Участник</th>}
          <th scope="col">Выдана</th>
          <th scope="col">Срок</th>
          <th scope="col">Возвращена</th>
          <th scope="col">Итог</th>
        </tr>
      </thead>
      <tbody>
        {loans.map((loan) => (
          <tr key={loan.id} data-overdue={loan.overdue || undefined}>
            <td data-label="Игра">
              <Link href={`/desk/games/${loan.gameId}`} className="strong">
                {loan.gameTitle}
              </Link>
              <span className="sub">{loan.inventoryNo}</span>
            </td>
            {withMember && (
              <td data-label="Участник">
                <Link href={`/desk/members/${loan.memberId}`}>{loan.memberName}</Link>
                <span className="sub">{loan.memberCardNo}</span>
              </td>
            )}
            <td data-label="Выдана">{formatMoment(loan.issuedAt)}</td>
            <td data-label="Срок">
              {formatDate(loan.dueOn)}
              {loan.renewals > 0 && <span className="sub">с продлением</span>}
            </td>
            <td data-label="Возвращена">
              {loan.returnedAt ? (
                formatMoment(loan.returnedAt)
              ) : (
                <span className="due">{loan.overdue ? "Просрочена" : "На руках"}</span>
              )}
            </td>
            <td data-label="Итог">
              {loan.outcome ? (
                OUTCOME_LABELS[loan.outcome]
              ) : (
                <Link href={`/desk/loans/${loan.id}/return`}>Принять возврат</Link>
              )}
              {loan.returnNote && <span className="sub">{loan.returnNote}</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Pages({
  path,
  q = "",
  page,
  hasMore,
}: {
  path: string;
  q?: string;
  page: number;
  hasMore: boolean;
}) {
  if (page === 1 && !hasMore) return null;
  const href = (to: number) => {
    const query = new URLSearchParams({ ...(q && { q }), ...(to > 1 && { page: String(to) }) });
    return query.size ? `${path}?${query}` : path;
  };
  return (
    <nav className="actions pages" aria-label="Страницы журнала">
      {page > 1 && (
        <Link href={href(page - 1)} className="btn">
          Более новые
        </Link>
      )}
      <span>Страница {page}</span>
      {hasMore && (
        <Link href={href(page + 1)} className="btn">
          Более старые
        </Link>
      )}
    </nav>
  );
}
