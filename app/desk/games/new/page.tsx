import type { Metadata } from "next";
import { NewGameForm } from "@/components/game-form";
import { requireStaff } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Новая игра" };

export default async function NewGamePage() {
  await requireStaff();
  return (
    <div className="narrow">
      <h1>Новая игра</h1>
      <p className="lead">Экземпляры с инвентарными номерами добавите на следующем шаге.</p>
      <div className="panel">
        <NewGameForm />
      </div>
    </div>
  );
}
