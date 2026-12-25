import { revalidatePath } from "next/cache";
import { guardPage, requireOwner } from "@/lib/staff";
import { getAccount, getComments, getMediaMetrics, getRecentMedia, replyToComment, IgError, type IgMetrics } from "@/lib/instagram";

export const dynamic = "force-dynamic";

const fmt = (n?: number) => (typeof n === "number" ? n.toLocaleString("es-ES") : "—");
const secs = (ms?: number) => (typeof ms === "number" ? `${(ms / 1000).toFixed(1)} s` : "—");

function MetricRow({ m, likes, comments }: { m: IgMetrics; likes?: number; comments?: number }) {
  const items = [
    ["Vistas", fmt(m.views)],
    ["Alcance", fmt(m.reach)],
    ["Me gusta", fmt(likes)],
    ["Coment.", fmt(comments)],
    ["Compartidos", fmt(m.shares)],
    ["Guardados", fmt(m.saved)],
    ["Visualiz. media", secs(m.ig_reels_avg_watch_time)],
  ];
  return (
    <dl className="grid grid-cols-4 sm:grid-cols-7 gap-2 text-center">
      {items.map(([k, v]) => (
        <div key={k} className="rounded-lg bg-[var(--muted)] px-2 py-1.5">
          <dt className="text-[10px] text-[var(--muted-foreground)]">{k}</dt>
          <dd className="m-0 text-sm font-semibold text-white tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

// Panel de Instagram (solo el dueño): métricas de los últimos reels y comentarios con respuesta.
export default async function AdminInstagramPage() {
  await guardPage("owner");

  async function reply(commentId: string, fd: FormData) {
    "use server";
    await requireOwner();
    const msg = String(fd.get("message") ?? "").trim().slice(0, 2000);
    if (!msg) return;
    await replyToComment(commentId, msg);
    revalidatePath("/admin/instagram");
  }

  let account, media;
  try {
    [account, media] = await Promise.all([getAccount(), getRecentMedia(12)]);
  } catch (e) {
    return (
      <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-4 text-sm text-red-200">
        <p className="font-semibold">No se ha podido conectar con Instagram.</p>
        <p className="mt-1 break-words">{e instanceof IgError ? e.message : "Error inesperado."}</p>
      </div>
    );
  }

  const rows = await Promise.all(media.map(async (p) => {
    const [ins, comments] = await Promise.all([
      getMediaMetrics(p.id),
      (p.comments_count ?? 0) > 0 ? getComments(p.id).catch(() => []) : Promise.resolve([]),
    ]);
    return { p, ...ins, comments };
  }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        {account.profile_picture_url && <img src={account.profile_picture_url} alt="" className="h-10 w-10 rounded-full" />}
        <div>
          <h2 className="text-lg font-semibold text-white">@{account.username}</h2>
          <p className="text-xs text-[var(--muted-foreground)]">{fmt(account.followers_count)} seguidores · {fmt(account.media_count)} publicaciones</p>
        </div>
      </div>

      {rows.map(({ p, metrics, error, comments }) => (
        <article key={p.id} className="rounded-xl bg-[var(--card)] border border-[var(--card-border)] p-4 flex flex-col sm:flex-row gap-4">
          <a href={p.permalink} target="_blank" rel="noreferrer" className="shrink-0">
            <img src={p.thumbnail_url ?? p.media_url} alt="" className="w-full sm:w-28 aspect-[9/16] object-cover rounded-lg bg-[var(--muted)]" />
          </a>
          <div className="flex-1 min-w-0 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-[var(--muted-foreground)]">
                {new Date(p.timestamp).toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid" })}
                {" · "}{p.media_product_type === "REELS" ? "Reel" : p.media_type.toLowerCase()}
              </p>
              <a href={p.permalink} target="_blank" rel="noreferrer" className="text-xs text-orange-300 hover:underline">Ver en Instagram</a>
            </div>
            <p className="text-sm text-white line-clamp-2">{p.caption?.split("\n")[0] ?? "(sin texto)"}</p>
            <MetricRow m={metrics} likes={p.like_count} comments={p.comments_count} />
            {error && <p className="text-xs text-amber-300 break-words">Métricas no disponibles: {error}</p>}

            {comments.length > 0 && (
              <details className="mt-1">
                <summary className="cursor-pointer text-sm text-[var(--muted-foreground)] hover:text-white">{comments.length} comentarios</summary>
                <ul className="mt-2 flex flex-col gap-3">
                  {comments.map((c) => (
                    <li key={c.id} className="rounded-lg bg-[var(--muted)] p-3 text-sm">
                      <p><span className="font-semibold text-white">@{c.username ?? "?"}</span> <span className="text-[var(--foreground)]">{c.text}</span></p>
                      {c.replies?.data.map((r) => (
                        <p key={r.id} className="mt-1 pl-3 border-l border-[var(--card-border)] text-xs"><span className="font-semibold text-white">@{r.username ?? "?"}</span> {r.text}</p>
                      ))}
                      <form action={reply.bind(null, c.id)} className="mt-2 flex gap-2">
                        <input name="message" maxLength={2000} placeholder="Responder en público…" className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--card-border)] text-xs text-white" />
                        <button className="px-3 py-1.5 rounded-lg bg-[var(--primary)] text-white text-xs font-semibold">Responder</button>
                      </form>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
