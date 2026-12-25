"use client";

import { blockMemberAction, createMemberAction, updateMemberAction } from "@/app/desk/actions";
import type { Member } from "@/lib/types";
import { Submit, useForm } from "./form";

function MemberForm({ form, member, submit }: { form: ReturnType<typeof useForm>; member?: Member; submit: string }) {
  const { pending, formProps, field, value, message } = form;
  const name = field("name");
  const cardNo = field("cardNo");
  const contact = field("contact");
  return (
    <form {...formProps} className="form">
      {member && <input type="hidden" name="id" value={member.id} />}
      <div className="field">
        <label htmlFor={name.id}>Имя и фамилия</label>
        <input {...name} required maxLength={120} autoComplete="off" defaultValue={value("name", member?.name)} />
      </div>
      <div className="field">
        <label htmlFor={cardNo.id}>Номер билета</label>
        <input {...cardNo} required maxLength={20} autoComplete="off" defaultValue={value("cardNo", member?.cardNo)} />
      </div>
      <div className="field">
        <label htmlFor={contact.id}>Как связаться</label>
        <input {...contact} maxLength={200} autoComplete="off" defaultValue={value("contact", member?.contact)} />
      </div>
      {message}
      <Submit pending={pending} busy="Сохраняем…">
        {submit}
      </Submit>
    </form>
  );
}

export function NewMemberForm() {
  const form = useForm(createMemberAction);
  return (
    // Без JS после отказа страница собирается заново: в закрытом блоке причину не видно
    <details className="reveal" open={Boolean(form.state.message)}>
      <summary className="btn btn-main">Новый участник</summary>
      <div className="reveal-body narrow">
        <MemberForm form={form} submit="Добавить участника" />
      </div>
    </details>
  );
}

export function EditMemberForm({ member }: { member: Member }) {
  return <MemberForm form={useForm(updateMemberAction)} member={member} submit="Сохранить" />;
}

export function BlockMemberForm({ member }: { member: Member }) {
  const { pending, formProps, message } = useForm(blockMemberAction);
  return (
    <form {...formProps} className="form">
      <input type="hidden" name="id" value={member.id} />
      <input type="hidden" name="blocked" value={member.blocked ? "0" : "1"} />
      <p>
        {member.blocked
          ? "Выдача закрыта: участник может только вернуть игры."
          : "Выдача открыта: участник может брать игры."}
      </p>
      {message}
      <Submit pending={pending} busy="Сохраняем…" className="btn">
        {member.blocked ? "Открыть выдачу" : "Закрыть выдачу"}
      </Submit>
    </form>
  );
}
