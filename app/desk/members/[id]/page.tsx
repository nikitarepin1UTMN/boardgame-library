import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Flash } from "@/components/flash";
import { History, Pages } from "@/components/history";
import { BlockMemberForm, EditMemberForm } from "@/components/member-forms";
import { OpenLoans } from "@/components/open-loans";
import { one, toId, toPage, type SearchParams } from "@/components/params";
import { requireStaff } from "@/lib/auth";
import { listLoanHistory, listOpenLoans } from "@/lib/loans";
import { getMember } from "@/lib/members";
import { MAX_OPEN_LOANS, type MemberSummary } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Участник" };

function whyNoLoans(member: MemberSummary) {
  if (member.blocked) return "Новые игры не выдать: выдача закрыта.";
  if (member.overdueLoans > 0) return "Новые игры не выдать: сначала нужно вернуть просроченные.";
  if (member.openLoans >= MAX_OPEN_LOANS) return `Новые игры не выдать: на руках уже ${member.openLoans}.`;
  return null;
}

export default async function MemberPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SearchParams;
}) {
  await requireStaff();
  const id = toId((await params).id);
  const member = (id && (await getMember(id))) || notFound();
  const query = await searchParams;
  const page = toPage(query.page);
  const [open, history] = await Promise.all([
    listOpenLoans({ memberId: member.id }),
    listLoanHistory({ memberId: member.id, page }),
  ]);
  const reason = whyNoLoans(member);

  return (
    <>
      {one(query.created) && <Flash>Участник добавлен. Можно выдавать игры.</Flash>}
      <div className="title-row">
        <h1>
          {member.name}, {member.cardNo}
        </h1>
        {reason ? (
          <p>{reason}</p>
        ) : (
          <Link href={`/desk?member=${member.id}`} className="btn btn-main">
            Выдать игру
          </Link>
        )}
      </div>
      <div className="desk-main reverse member">
        <div className="side">
          <section>
            <h2>Игры на руках</h2>
            {open.length > 0 ? <OpenLoans loans={open} withMember={false} /> : <p>Сейчас на руках ничего нет.</p>}
          </section>
          <section>
            <h2>История</h2>
            {history.loans.length > 0 ? (
              <History loans={history.loans} withMember={false} />
            ) : (
              <p>{page > 1 ? "На этой странице записей нет." : "Участник ещё не брал игры."}</p>
            )}
            <Pages path={`/desk/members/${member.id}`} page={page} hasMore={history.hasMore} />
          </section>
        </div>
        <div className="side">
          <section className="panel">
            <h2>Данные</h2>
            <EditMemberForm member={member} />
          </section>
          <section className="panel">
            <h2>Выдача</h2>
            <BlockMemberForm member={member} />
          </section>
        </div>
      </div>
    </>
  );
}
