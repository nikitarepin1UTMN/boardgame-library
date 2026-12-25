import Link from "next/link";
import type { Loan } from "@/lib/types";
import { dueText } from "./format";
import { RenewButton } from "./renew-button";
import { Stamp } from "./stamp";

export function OpenLoans({ loans, withMember = true }: { loans: Loan[]; withMember?: boolean }) {
  return (
    <table className="table loans">
      <thead>
        <tr>
          <th scope="col">Игра</th>
          {withMember && <th scope="col">У кого</th>}
          <th scope="col">Вернуть до</th>
          <th scope="col">
            <span className="sr-only">Действия</span>
          </th>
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
              <td data-label="У кого">
                <Link href={`/desk/members/${loan.memberId}`}>{loan.memberName}</Link>
                <span className="sub">{loan.memberCardNo}</span>
              </td>
            )}
            <td data-label="Вернуть до">
              <div className="due-cell">
                <Stamp loan={loan} />
                <span className="due">{dueText(loan)}</span>
              </div>
            </td>
            <td>
              <div className="actions">
                <Link href={`/desk/loans/${loan.id}/return`} className="btn">
                  Принять возврат
                  <span className="sr-only">
                    : {loan.gameTitle}, {loan.inventoryNo}
                  </span>
                </Link>
                <RenewButton loan={loan} />
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
