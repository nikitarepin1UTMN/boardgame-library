import type { Metadata } from "next";
import Link from "next/link";
import { Flash } from "@/components/flash";
import { plural } from "@/components/format";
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
      <p className="summary">
        {stats.onLoan === 0 ? "Все игры в клубе" : `На руках ${plural(stats.onLoan, "игра", "игры", "игр")}`}
        {stats.overdue > 0 && (
          <>
            , <strong>{plural(stats.overdue, "просрочена", "просрочены", "просрочены")}</strong>
          </>
        )}
        . На полке {plural(stats.available, "коробка", "коробки", "коробок")}
        {stats.inService > 0 && `, ещё ${stats.inService} на проверке`}.
      </p>
      <div className="desk-main">
        <section className="panel">
          <h1 className="h2">Выдать игру</h1>
          {members.length === 0 ? (
            <p>
              Сначала <Link href="/desk/members">добавьте участника</Link>: выдавать пока некому.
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
            <p>Пусто: ничего не выдано. Выданная игра появится здесь.</p>
          ) : (
            <OpenLoans loans={loans} />
          )}
        </section>
      </div>
    </>
  );
}
