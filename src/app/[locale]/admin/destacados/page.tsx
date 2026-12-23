import { guardPage } from "@/lib/staff";
import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/navigation";
import { toggleFeaturedAction, deleteFeaturedAction } from "@/actions/featured";
import { toMadridInput } from "@/lib/schedule";
import { FeaturedForm, type FeaturedDraft } from "./featured-form";

const fmt = (d: Date) => d.toLocaleString("es-ES", { timeZone: "Europe/Madrid", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function AdminFeaturedPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const staff = await guardPage("featured");
  const { edit } = await searchParams;
  const events = await prisma.featuredEvent.findMany({ orderBy: [{ active: "desc" }, { startsAt: "asc" }], take: 50 });
  const now = new Date();
  const editing = edit ? events.find((e) => e.id === edit) : undefined;
  const draft: FeaturedDraft = editing
    ? { id: editing.id, kicker: editing.kicker, title: editing.title, subtitle: editing.subtitle ?? "", ctaLabel: editing.ctaLabel, href: editing.href,
        startsAt: toMadridInput(editing.startsAt), endsAt: editing.endsAt ? toMadridInput(editing.endsAt) : "", imageUrl: editing.imageUrl }
    : { kicker: "Concurso de mundos", title: "", subtitle: "", ctaLabel: "Apuntarme", href: "", startsAt: "", endsAt: "", imageUrl: null };
  // El que se muestra en Inicio: el activo, no terminado, que empieza antes
  const shown = events.find((e) => e.active && (!e.endsAt || e.endsAt > now));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold text-white">Destacados de Inicio</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-0.5">El primer hueco del carrusel está reservado para esto. Los otros dos se llenan solos con parties (con temporizador si tienen horario).</p>
      </div>

      <FeaturedForm draft={draft} />

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold text-white">Todos ({events.length})</h2>
        {events.length === 0 && <p className="text-sm text-[var(--muted-foreground)]">Aún no hay ninguno: mientras tanto, Inicio enseña «Próximamente» en el hueco reservado.</p>}
        {events.map((e) => {
          const ended = !!e.endsAt && e.endsAt <= now;
          const status = !e.active ? "Oculto" : ended ? "Terminado" : e.startsAt <= now ? "En curso" : "Próximo";
          return (
            <div key={e.id} className="flex items-center gap-3 rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-3">
              {e.imageUrl ? <img src={e.imageUrl} alt="" className="w-12 h-16 rounded-lg object-cover flex-shrink-0" /> : <span className="w-12 h-16 rounded-lg bg-[var(--muted)] flex-shrink-0" />}
              <div className="min-w-0 flex-1">
                <p className="text-[11px] uppercase tracking-wider text-[#5eead4]">{e.kicker}{shown?.id === e.id && <span className="ml-2 text-orange-300">· en Inicio ahora</span>}</p>
                <p className="text-sm font-semibold text-white truncate">{e.title}</p>
                <p className="text-xs text-[var(--muted-foreground)]">{status} · {fmt(e.startsAt)}{e.endsAt ? ` → ${fmt(e.endsAt)}` : ""}</p>
              </div>
              <Link href={`/admin/destacados?edit=${e.id}`} className="text-xs px-2.5 py-1.5 rounded-lg border border-[var(--card-border)] text-white hover:bg-[var(--muted)]">Editar</Link>
              <form action={toggleFeaturedAction.bind(null, e.id)}><button className="text-xs px-2.5 py-1.5 rounded-lg border border-[var(--card-border)] text-white hover:bg-[var(--muted)]">{e.active ? "Ocultar" : "Mostrar"}</button></form>
              <form action={deleteFeaturedAction.bind(null, e.id)}><button className="text-xs px-2.5 py-1.5 rounded-lg text-red-300 hover:bg-red-500/10">Borrar</button></form>
            </div>
          );
        })}
      </section>
    </div>
  );
}
