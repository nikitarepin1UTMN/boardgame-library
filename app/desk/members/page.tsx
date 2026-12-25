import type { Metadata } from "next";
import Link from "next/link";
import { NewMemberForm } from "@/components/member-forms";
import { one, type SearchParams } from "@/components/params";
import { SearchForm } from "@/components/search-form";
import { requireStaff } from "@/lib/auth";
import { listMembers } from "@/lib/members";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Участники" };

export default async function MembersPage({ searchParams }: { searchParams: SearchParams }) {
  await requireStaff();
  const q = one((await searchParams).q);
  const members = await listMembers(q || undefined);

  return (
    <>
      <h1>Участники</h1>
      <details className="reveal">
        <summary className="btn btn-main">Новый участник</summary>
        <div className="reveal-body narrow">
          <NewMemberForm />
        </div>
      </details>
      <SearchForm q={q} label="Имя, билет или контакт" />
      {members.length > 0 ? (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Участник</th>
              <th scope="col">Билет</th>
              <th scope="col">Контакт</th>
              <th scope="col">На руках</th>
              <th scope="col">Выдача</th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr key={member.id} data-overdue={member.overdueLoans > 0 || undefined}>
                <td data-label="Участник">
                  <Link href={`/desk/members/${member.id}`} className="strong">
                    {member.name}
                  </Link>
                </td>
                <td data-label="Билет">{member.cardNo}</td>
                <td data-label="Контакт">{member.contact || "Не указано"}</td>
                <td data-label="На руках">
                  <span>
                    {member.openLoans}
                    {member.overdueLoans > 0 && <span className="due">, просрочено {member.overdueLoans}</span>}
                  </span>
                </td>
                <td data-label="Выдача">{member.blocked ? "Закрыта" : "Открыта"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : q ? (
        <p>
          По запросу «{q}» никого нет. Проверьте написание или <Link href="/desk/members">откройте весь список</Link>.
        </p>
      ) : (
        <p>Участников пока нет. Добавьте первого кнопкой «Новый участник».</p>
      )}
    </>
  );
}
