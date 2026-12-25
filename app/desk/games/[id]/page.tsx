import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyActions, NewCopyForm } from "@/components/copy-forms";
import { CopyStateLabel } from "@/components/copy-state";
import { Flash } from "@/components/flash";
import { formatDate } from "@/components/format";
import { EditGameForm } from "@/components/game-form";
import { one, toId, type SearchParams } from "@/components/params";
import { requireStaff } from "@/lib/auth";
import { listCopies } from "@/lib/copies";
import { getGame } from "@/lib/games";
import { listOpenLoans } from "@/lib/loans";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Игра и экземпляры" };

export default async function DeskGamePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SearchParams;
}) {
  await requireStaff();
  const id = toId((await params).id);
  const game = (id && (await getGame(id))) || notFound();
  const [copies, loans, query] = await Promise.all([
    listCopies({ gameId: game.id }),
    listOpenLoans(),
    searchParams,
  ]);
  const loanByCopy = new Map(loans.map((loan) => [loan.copyId, loan]));

  return (
    <>
      {one(query.created) && <Flash>Игра добавлена. Теперь добавьте экземпляр, чтобы её можно было выдать.</Flash>}
      <div className="title-row">
        <h1>{game.title}</h1>
        <Link href={`/games/${game.id}`} className="btn">
          Открыть в каталоге
        </Link>
      </div>
      <div className="desk-main reverse">
        <section>
          <h2>Экземпляры</h2>
          {copies.length === 0 && <p>Экземпляров пока нет. Добавьте первый, и игру можно будет выдавать.</p>}
          <ul className="copies">
            {copies.map((copy) => (
              <li key={copy.id} data-overdue={copy.state === "overdue" || undefined}>
                <div>
                  <h3>{copy.inventoryNo}</h3>
                  <CopyStateLabel state={copy.state} />
                  {copy.memberId && copy.dueOn && (
                    <p>
                      <Link href={`/desk/members/${copy.memberId}`}>{copy.memberName}</Link>, до{" "}
                      {formatDate(copy.dueOn)}
                    </p>
                  )}
                  {copy.note && <p className="hint">{copy.note}</p>}
                </div>
                <CopyActions copy={copy} loan={loanByCopy.get(copy.id)} />
              </li>
            ))}
          </ul>
          <div className="panel">
            <h3>Новый экземпляр</h3>
            <NewCopyForm gameId={game.id} />
          </div>
        </section>
        <section className="panel">
          <h2>Описание и комплект</h2>
          <EditGameForm game={game} />
        </section>
      </div>
    </>
  );
}
