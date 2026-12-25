import type { Metadata } from "next";
import Link from "next/link";
import { History, Pages } from "@/components/history";
import { one, toPage, type SearchParams } from "@/components/params";
import { SearchForm } from "@/components/search-form";
import { requireStaff } from "@/lib/auth";
import { listLoanHistory } from "@/lib/loans";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Журнал выдач" };

export default async function JournalPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const params = await searchParams;
  const q = one(params.q);
  const page = toPage(params.page);
  const { loans, hasMore } = await listLoanHistory({ q: q || undefined, page });

  return (
    <>
      <h1>Журнал выдач</h1>
      <SearchForm q={q} label="Игра, инвентарный номер, участник или билет" />
      {loans.length > 0 ? (
        <History loans={loans} />
      ) : page > 1 ? (
        <p>
          На этой странице записей нет. <Link href="/desk/journal">Открыть начало журнала</Link>
        </p>
      ) : q ? (
        <p>
          По запросу «{q}» выдач нет. Проверьте написание или <Link href="/desk/journal">откройте весь журнал</Link>.
        </p>
      ) : (
        <p>
          Выдач ещё не было. <Link href="/desk">Выдать первую игру</Link>
        </p>
      )}
      <Pages path="/desk/journal" q={q} page={page} hasMore={hasMore} />
    </>
  );
}
