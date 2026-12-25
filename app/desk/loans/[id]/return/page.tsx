import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { dueText, formatDate, formatMoment } from "@/components/format";
import { toId } from "@/components/params";
import { ReturnForm } from "@/components/return-form";
import { requireStaff } from "@/lib/auth";
import { getLoan } from "@/lib/loans";
import { OUTCOME_LABELS } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Приём возврата" };

export default async function ReturnPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const id = toId((await params).id);
  const loan = (id && (await getLoan(id))) || notFound();

  return (
    <div className="narrow">
      <h1>Приём возврата</h1>
      <p className="lead">
        <Link href={`/desk/games/${loan.gameId}`}>{loan.gameTitle}</Link>, {loan.inventoryNo}.{" "}
        <Link href={`/desk/members/${loan.memberId}`}>{loan.memberName}</Link>, {loan.memberCardNo}. Выдана{" "}
        {formatMoment(loan.issuedAt)}, срок до {formatDate(loan.dueOn)}.
      </p>
      {loan.returnedAt ? (
        <>
          <p className="message">
            Эту игру уже приняли {formatMoment(loan.returnedAt)}
            {loan.outcome && `. Итог: ${OUTCOME_LABELS[loan.outcome].toLowerCase()}`}.
          </p>
          <Link href="/desk" className="btn">
            К играм на руках
          </Link>
        </>
      ) : (
        <>
          {loan.overdue && <p className="due-overdue">{dueText(loan)}</p>}
          <ReturnForm loanId={loan.id} parts={loan.parts} />
        </>
      )}
    </div>
  );
}
