import type { Metadata } from "next";
import Link from "next/link";
import { Flash } from "@/components/flash";
import { IssueForm } from "@/components/issue-form";
import { OpenLoans } from "@/components/open-loans";
import { one, toId, type SearchParams } from "@/components/params";
import { requireStaff } from "@/lib/auth";
import { listCopies } from "@/lib/copies";
import { getDeskStats, getLoan, listOpenLoans } from "@/lib/loans";
import { listMembers } from "@/lib/members";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Выдача и возврат" };

const RETURNED = {
  complete: "Экземпляр снова на полке.",
  incomplete: "Экземпляр отправлен на проверку.",
  lost: "Экземпляр отмечен как утерянный.",
};

export default async function DeskPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const params = await searchParams;
  const returnedId = toId(one(params.returned));
  const memberId = toId(one(params.member));
  const copyId = toId(one(params.copy));
  const [stats, loans, copies, members, returned] = await Promise.all([
    getDeskStats(),
    listOpenLoans(),
    listCopies({ state: "available" }),
    listMembers(),
    returnedId && getLoan(returnedId),
  ]);

  return (
    <>
      {returned && returned.outcome && (
        <Flash>
          Возврат принят: {returned.gameTitle}, {returned.inventoryNo}. {RETURNED[returned.outcome]}{" "}
          <Link href={`/desk/games/${returned.gameId}`}>Открыть игру</Link>
        </Flash>
      )}
      <dl className="stats">
        <div data-overdue={stats.overdue > 0 || undefined}>
          <dt>Просрочено</dt>
          <dd>{stats.overdue}</dd>
        </div>
        <div>
          <dt>Всего на руках</dt>
          <dd>{stats.onLoan}</dd>
        </div>
        <div>
          <dt>На полке</dt>
          <dd>{stats.available}</dd>
        </div>
        <div>
          <dt>На проверке</dt>
          <dd>{stats.inService}</dd>
        </div>
      </dl>
      <div className="desk-main">
        <section className="panel">
          <h1 className="h2">Выдать игру</h1>
          {members.length === 0 ? (
            <p>
              Сначала <Link href="/desk/members">добавьте участника</Link>: выдавать пока некому.
            </p>
          ) : copies.length === 0 ? (
            <p>
              На полке нет свободных экземпляров. Примите возврат или{" "}
              <Link href="/desk/games">добавьте экземпляр</Link>.
            </p>
          ) : (
            <IssueForm
              key={`${memberId}-${copyId}`}
              members={members}
              copies={copies}
              memberId={memberId}
              copyId={copyId}
            />
          )}
        </section>
        <section>
          <h2>Игры на руках</h2>
          {loans.length === 0 ? (
            <p>Все игры в клубе. Когда вы выдадите игру, она появится здесь.</p>
          ) : (
            <OpenLoans loans={loans} />
          )}
        </section>
      </div>
    </>
  );
}
