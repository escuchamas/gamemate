import { guardPage } from "@/lib/staff";
import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/navigation";
import { moderateFanGameAction } from "@/actions/fangames";
import { cld, FAN_GENRES, isKey } from "@/lib/fangames";

// Moderación de fichas de juegos fanmade: primero las pendientes.
export default async function AdminFanGamesPage() {
  const staff = await guardPage("owner");
  const games = await prisma.fanGame.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
    include: { creator: { select: { username: true, email: true } } },
  });
  const order = { PENDING: 0, REJECTED: 1, APPROVED: 2 } as const;
  games.sort((a, b) => order[a.status] - order[b.status]);

  async function approve(id: string) { "use server"; await moderateFanGameAction(id, "APPROVED"); }
  async function reject(id: string, fd: FormData) { "use server"; await moderateFanGameAction(id, "REJECTED", String(fd.get("note") ?? "").trim()); }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold text-white">Juegos fanmade ({games.filter((g) => g.status === "PENDING").length} pendientes)</h2>
      {games.length === 0 && <p className="text-sm text-[var(--muted-foreground)]">Todavía no hay fichas.</p>}
      {games.map((g) => (
        <article key={g.id} className="rounded-xl bg-[var(--card)] border border-[var(--card-border)] p-4 flex flex-col sm:flex-row gap-4">
          <img src={cld(g.coverUrl, "c_fill,w_320,h_180,f_auto,q_auto")} alt="" className="w-full sm:w-48 aspect-video object-cover rounded-lg" />
          <div className="flex-1 min-w-0 flex flex-col gap-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-[11px] px-2 py-0.5 rounded-full ${g.status === "PENDING" ? "bg-yellow-500/15 text-yellow-300" : g.status === "APPROVED" ? "bg-green-500/15 text-green-300" : "bg-red-500/15 text-red-300"}`}>
                {g.status === "PENDING" ? "Pendiente" : g.status === "APPROVED" ? "Aprobado" : "Rechazado"}
              </span>
              <Link href={`/juegos-fanmade/${g.slug}`} className="font-semibold text-white hover:text-orange-300 truncate">{g.title}</Link>
            </div>
            <p className="text-sm text-[var(--muted-foreground)]">{g.tagline}</p>
            <p className="text-xs text-[var(--muted-foreground)]">
              {g.kind === "FANGAME" ? `Fangame de ${g.basedOn}` : "Indie"} · {isKey(FAN_GENRES, g.genre) ? FAN_GENRES[g.genre] : g.genre} · {g.creator.username ?? g.creator.email} · {g.totalVotes} votos
            </p>
            <p className="text-xs text-[var(--muted-foreground)] break-all">
              {[g.itchUrl, g.gamejoltUrl, g.steamUrl, g.websiteUrl, g.discordUrl].filter(Boolean).join(" · ")}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              {g.status !== "APPROVED" && (
                <form action={approve.bind(null, g.id)}>
                  <button className="px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-500 text-white text-xs font-semibold">Aprobar</button>
                </form>
              )}
              {g.status !== "REJECTED" && (
                <form action={reject.bind(null, g.id)} className="flex items-center gap-2">
                  <input name="note" maxLength={300} placeholder="Motivo (lo verá el autor)" className="px-2 py-1.5 rounded-lg bg-[var(--muted)] border border-[var(--card-border)] text-xs text-white w-56" />
                  <button className="px-3 py-1.5 rounded-lg bg-red-600/80 hover:bg-red-500 text-white text-xs font-semibold">{g.status === "APPROVED" ? "Retirar" : "Rechazar"}</button>
                </form>
              )}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
