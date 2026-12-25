"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/components/form";
import { login, loginDemo } from "@/lib/auth";

export async function loginAction(_: FormState, data: FormData): Promise<FormState> {
  const password = data.get("password");
  if (typeof password !== "string" || !password) {
    return { message: "Введите пароль дежурного.", field: "password" };
  }
  if (!(await login(password))) {
    return { message: "Пароль не подошёл. Проверьте раскладку и попробуйте ещё раз.", field: "password" };
  }
  redirect("/desk");
}

export async function loginDemoAction(): Promise<FormState> {
  if (!(await loginDemo())) return { message: "Демо-вход выключен. Войдите по паролю." };
  redirect("/desk");
}
