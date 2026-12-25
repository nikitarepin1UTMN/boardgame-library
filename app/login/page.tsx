import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isDemo, isStaff } from "@/lib/auth";
import { DemoForm, LoginForm } from "./login-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Вход для дежурного" };

export default async function LoginPage() {
  if (await isStaff()) redirect("/desk");
  return (
    <div className="plain">
      <h1>Вход для дежурного</h1>
      <p>Каталог открыт всем, вход нужен только тем, кто выдаёт и принимает игры.</p>
      <LoginForm />
      {isDemo() && <DemoForm />}
    </div>
  );
}
