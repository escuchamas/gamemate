import { prisma } from "@/lib/prisma";
import { Avatar } from "@/components/ui/avatar";
import { guardPage, PERM_LABELS, type Perm } from "@/lib/staff";
import { setModeratorPermAction, removeModeratorAction } from "@/actions/moderation";
import { AddModForm } from "./add-mod-form";

const FIELDS: Record<Perm, "canBan" | "canDeleteParties" | "canMessageAnyone" | "canManageFeatured"> = {
  ban: "canBan", deleteParties: "canDeleteParties", message: "canMessageAnyone", featured: "canManageFeatured",
};

export default async function AdminTeamPage() {
  await guardPage("owner");
  const mods = await prisma.moderator.findMany({
    orderBy: { createdAt: "asc" },
    include: { user: { select: { id: true, name: true, username: true, image: true, _count: { select: { modActions: true } } } } },
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold text-white">Equipo de moderación</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-0.5">Cada permiso se activa por separado. Todo lo que hagan queda en Registro, con su justificación.</p>
      </div>
      <AddModForm />
      {mods.length === 0 ? <p className="text-sm text-[var(--muted-foreground)]">Aún no hay moderadores.</p> : (
        <ul className="flex flex-col gap-3">
          {mods.map((m) => (
            <li key={m.userId} className="rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-4 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <Avatar image={m.user.image} name={m.user.name} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white truncate">{m.user.name ?? m.user.username}</p>
                  <p className="text-xs text-[var(--muted-foreground)]">@{m.user.username ?? "—"} · {m.user._count.modActions} acciones registradas</p>
                </div>
                <form action={removeModeratorAction.bind(null, m.userId)}><button className="text-xs text-red-300 hover:text-red-200">Quitar del equipo</button></form>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                {(Object.keys(PERM_LABELS) as Perm[]).map((p) => {
                  const on = m[FIELDS[p]];
                  return (
                    <form key={p} action={setModeratorPermAction.bind(null, m.userId, p, !on)}>
                      <button aria-pressed={on} className={`w-full flex items-center gap-3 rounded-lg border p-2.5 text-left transition-colors ${on ? "border-[var(--accent)]/60 bg-[var(--accent)]/10" : "border-[var(--card-border)] bg-[var(--muted)] hover:border-[var(--accent)]/30"}`}>
                        <span className={`w-9 h-5 rounded-full relative flex-shrink-0 transition-colors ${on ? "bg-[var(--accent)]" : "bg-[var(--card-border)]"}`} aria-hidden>
                          <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
                        </span>
                        <span className="min-w-0"><span className="block text-sm text-white">{PERM_LABELS[p].label}</span><span className="block text-[11px] text-[var(--muted-foreground)]">{PERM_LABELS[p].desc}</span></span>
                      </button>
                    </form>
                  );
                })}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
