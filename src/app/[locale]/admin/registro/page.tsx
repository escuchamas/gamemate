import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/navigation";
import { guardPage } from "@/lib/staff";
import { resolveAppealAction } from "@/actions/moderation";

const ACTION: Record<string, { label: string; cls: string }> = {
  BAN: { label: "Baneo", cls: "bg-red-500/15 text-red-300 border-red-500/30" },
  UNBAN: { label: "Desbaneo", cls: "bg-green-500/15 text-green-300 border-green-500/30" },
  DELETE_PARTY: { label: "Party borrada", cls: "bg-red-500/15 text-red-300 border-red-500/30" },
  CLOSE_PARTY: { label: "Party cerrada", cls: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
  DELETE_MESSAGE: { label: "Mensaje borrado", cls: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
  STAFF_MESSAGE: { label: "Mensaje de moderación", cls: "bg-sky-500/15 text-sky-300 border-sky-500/30" },
  GRANT_XP: { label: "Experiencia por asistencia", cls: "bg-green-500/15 text-green-300 border-green-500/30" },
  APPEAL_ACCEPTED: { label: "Réplica aceptada", cls: "bg-green-500/15 text-green-300 border-green-500/30" },
  APPEAL_REJECTED: { label: "Réplica rechazada", cls: "bg-[var(--muted)] text-[var(--muted-foreground)] border-[var(--card-border)]" },
};
const fmt = (d: Date) => d.toLocaleString("es-ES", { timeZone: "Europe/Madrid", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function AdminLogPage({ searchParams }: { searchParams: Promise<{ por?: string }> }) {
  await guardPage("owner");
  const { por } = await searchParams;
  const [appeals, actions, actors] = await Promise.all([
    prisma.banAppeal.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, include: { user: { select: { id: true, name: true, username: true, banReason: true } } } }),
    prisma.modAction.findMany({ where: por ? { actorId: por } : {}, orderBy: { createdAt: "desc" }, take: 200, include: { actor: { select: { id: true, name: true, username: true } } } }),
    prisma.modAction.groupBy({ by: ["actorId"], _count: { _all: true } }),
  ]);
  const actorNames = new Map(actions.filter((a) => a.actor).map((a) => [a.actor!.id, a.actor!.username ?? a.actor!.name ?? "?"]));

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h1 className="text-xl font-bold text-white">Réplicas pendientes ({appeals.length})</h1>
        {appeals.length === 0 && <p className="text-sm text-[var(--muted-foreground)]">Nadie está esperando respuesta.</p>}
        {appeals.map((a) => (
          <article key={a.id} className="rounded-xl border border-amber-500/30 bg-[var(--card)] p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-white">@{a.user.username ?? a.user.name} <span className="font-normal text-[var(--muted-foreground)]">· {fmt(a.createdAt)}</span></p>
              <Link href={`/admin/users/${a.user.id}`} className="text-xs text-[var(--muted-foreground)] hover:text-white">Ver su actividad →</Link>
            </div>
            <p className="text-xs text-red-300">Motivo del ban: {a.user.banReason ?? "—"}</p>
            <blockquote className="rounded-lg bg-[var(--muted)] p-3 text-sm text-white whitespace-pre-wrap">{a.message}</blockquote>
            <form className="flex flex-col gap-2">
              <textarea name="note" rows={2} maxLength={1000} placeholder="Nota para el usuario (opcional, le llega por correo)" className="rounded-lg border border-[var(--card-border)] bg-[var(--muted)] p-2 text-xs text-white focus:outline-none focus:border-orange-500" />
              <div className="flex gap-2">
                <button formAction={resolveAppealAction.bind(null, a.id, true)} className="text-xs px-3 py-1.5 rounded-lg bg-green-600/80 text-white hover:bg-green-600">Aceptar y levantar ban</button>
                <button formAction={resolveAppealAction.bind(null, a.id, false)} className="text-xs px-3 py-1.5 rounded-lg border border-[var(--card-border)] text-white hover:bg-[var(--muted)]">Mantener ban</button>
              </div>
            </form>
          </article>
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-white">Registro de moderación</h2>
          <nav className="flex flex-wrap gap-1 text-xs" aria-label="Filtrar por persona">
            <Link href="/admin/registro" className={`px-2.5 py-1 rounded-full border ${!por ? "border-[var(--accent)] text-white" : "border-[var(--card-border)] text-[var(--muted-foreground)]"}`}>Todos</Link>
            {actors.filter((x) => x.actorId).map((x) => (
              <Link key={x.actorId} href={`/admin/registro?por=${x.actorId}`} className={`px-2.5 py-1 rounded-full border ${por === x.actorId ? "border-[var(--accent)] text-white" : "border-[var(--card-border)] text-[var(--muted-foreground)]"}`}>
                {actorNames.get(x.actorId!) ?? "Moderador"} ({x._count._all})
              </Link>
            ))}
          </nav>
        </div>
        {actions.length === 0 && <p className="text-sm text-[var(--muted-foreground)]">Todavía no hay acciones registradas.</p>}
        <ul className="flex flex-col gap-2">
          {actions.map((a) => {
            const t = ACTION[a.action] ?? { label: a.action, cls: "bg-[var(--muted)] text-white border-[var(--card-border)]" };
            return (
              <li key={a.id} className="rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-3 flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`px-2 py-0.5 rounded-full border ${t.cls}`}>{t.label}</span>
                  <span className="text-white font-medium">{a.targetLabel}</span>
                  <span className="text-[var(--muted-foreground)]">por {a.actor ? `@${a.actor.username ?? a.actor.name}` : "cuenta borrada"} · {fmt(a.createdAt)}</span>
                  {a.targetUserId && <Link href={`/admin/users/${a.targetUserId}`} className="ml-auto text-[var(--muted-foreground)] hover:text-white">Ver usuario →</Link>}
                </div>
                <p className="text-sm text-[var(--foreground)] whitespace-pre-wrap">{a.reason}</p>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
