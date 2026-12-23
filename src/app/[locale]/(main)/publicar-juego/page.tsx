import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";
import { FanGameForm } from "./fan-game-form";

export const metadata: Metadata = {
  title: "Publicar tu juego fanmade o indie",
  robots: NOINDEX,
  description: "Publica tu fangame o juego indie en GameMate y encuentra jugadores y testers.",
};

export default async function PublishFanGamePage() {
  const session = await auth();
  if (!session) redirect("/login");

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold text-white">Publica tu juego</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">
          Fangames e indies hechos por la comunidad. Tu ficha aparece en el portal de juegos fanmade cuando la revisemos,
          y la gente puede votarla, seguir tus enlaces y apuntarse como tester.
        </p>
      </div>
      <FanGameForm />
    </div>
  );
}
