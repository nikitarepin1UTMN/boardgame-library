"use client";

import { Submit, useForm } from "@/components/form";
import { loginAction, loginDemoAction } from "./actions";

export function LoginForm() {
  const { pending, formProps, field, message } = useForm(loginAction);
  const password = field("password");
  return (
    <form {...formProps} className="form login-form">
      <div className="field">
        <label htmlFor={password.id}>Пароль дежурного</label>
        <input {...password} type="password" autoComplete="current-password" maxLength={200} required />
      </div>
      {message}
      <Submit pending={pending} busy="Входим…">
        Войти
      </Submit>
    </form>
  );
}

export function DemoForm() {
  const { pending, formProps, message } = useForm(loginDemoAction);
  return (
    <form {...formProps} className="form login-form">
      <h2>Посмотреть без пароля</h2>
      <p>В демо все участники и выдачи вымышленные. Можно выдавать, принимать и менять что угодно.</p>
      {message}
      <Submit pending={pending} busy="Входим…" className="btn">
        Войти в демо
      </Submit>
    </form>
  );
}
