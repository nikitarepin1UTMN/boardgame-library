"use client";

import { Submit, useForm } from "@/components/form";
import { loginAction, loginDemoAction } from "./actions";

export function LoginForm({ demo }: { demo: boolean }) {
  const { pending, formProps, field, message } = useForm(loginAction);
  const password = field("password");
  return (
    <form {...formProps} className="form login-form">
      <div className="field">
        <label htmlFor={password.id}>Пароль дежурного</label>
        <input {...password} type="password" autoComplete="current-password" maxLength={200} required />
      </div>
      {message}
      <Submit pending={pending} busy="Входим…" className={demo ? "btn" : "btn btn-main"}>
        Войти
      </Submit>
    </form>
  );
}

export function DemoForm() {
  const { pending, formProps, message } = useForm(loginDemoAction);
  return (
    <form {...formProps} className="form login-form">
      <p>Хотите просто посмотреть? Зайдите в демо: люди в нём выдуманные, менять можно всё.</p>
      {message}
      <Submit pending={pending} busy="Входим…" className="btn btn-main btn-big">
        Войти в демо
      </Submit>
    </form>
  );
}
