import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { NOINDEX } from "@/lib/seo";
import { verifyAppealToken } from "@/lib/staff";
import { AppealForm } from "./appeal-form";

export const metadata: Metadata = { title: "Réplica a una suspensión", robots: NOINDEX };
export const dynamic = "force-dynamic";

// Página pública (el baneado no puede iniciar sesión): se entra con el enlace firmado del correo
export default async function ReplicaPage({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t = "" } = await searchParams;
  const userId = verifyAppealToken(t);
  const user = userId ? await prisma.user.findUnique({ where: { id: userId }, select: { banned: true, banReason: true, banAppeals: { where: { status: "PENDING" }, select: { id: true }, take: 1 } } }) : null;

  return (
    <main className="max-w-xl mx-auto w-full px-4 py-12 flex flex-col gap-5">
      <img src="/logo.png" alt="GameMate" className="h-7 self-start" />
      <h1 className="text-2xl font-bold text-white">Derecho a réplica</h1>
      {!user ? (
        <p className="text-sm text-[var(--muted-foreground)]">Este enlace no es válido o ha caducado (duran 30 días). Si necesitas ayuda, escríbenos a <a href="mailto:hola@gamemate.es" className="text-[var(--accent)]">hola@gamemate.es</a>.</p>
      ) : !user.banned ? (
        <p className="text-sm text-[var(--muted-foreground)]">Tu cuenta ya no está suspendida. Puedes volver a entrar con normalidad.</p>
      ) : (
        <>
          <div className="rounded-xl border-l-4 border-orange-500 bg-[var(--card)] p-4">
            <p className="text-xs uppercase tracking-wider text-[var(--muted-foreground)]">Motivo de la suspensión</p>
            <p className="text-sm text-white mt-1">{user.banReason ?? "Incumplimiento de normas"}</p>
          </div>
          <p className="text-sm text-[var(--muted-foreground)]">Lo revisa una persona del equipo, no un robot. Si nos equivocamos, levantamos la suspensión y te avisamos por correo.</p>
          {user.banAppeals.length ? <p role="status" className="text-sm text-white">Ya tenemos tu réplica y la estamos revisando. Te responderemos por correo.</p> : <AppealForm token={t} />}
        </>
      )}
    </main>
  );
}
