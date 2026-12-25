// Cliente mínimo de la API de Instagram (Graph API) para la cuenta propia @gamemate.es.
// El token es de un usuario del sistema de Meta (no caduca) y vive solo en la variable IG_TOKEN.
// Nunca se envía al navegador ni se escribe en logs.

const GRAPH = "https://graph.facebook.com/v23.0";
// Portfolio de Meta que tiene la app y comparte la cuenta (ver memoria del proyecto)
const BUSINESS_ID = "151377934557615";
const IG_ACCOUNT_ID = "17841432028003920";

export class IgError extends Error {}

function token(): string {
  const t = process.env.IG_TOKEN;
  if (!t) throw new IgError("Falta la variable IG_TOKEN en Vercel.");
  return t;
}

async function graph<T>(path: string, params: Record<string, string> = {}, init?: { method?: "GET" | "POST" }): Promise<T> {
  const method = init?.method ?? "GET";
  const qs = new URLSearchParams(params);
  const url = `${GRAPH}/${path}`;
  const res = method === "GET"
    ? await fetch(`${url}?${qs}`, { headers: { Authorization: `Bearer ${token()}` }, cache: "no-store" })
    : await fetch(url, { method, headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/x-www-form-urlencoded" }, body: qs, cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.error) {
    const e = data?.error;
    throw new IgError(e ? `${e.message ?? "Error"} (código ${e.code ?? "?"}${e.error_subcode ? `/${e.error_subcode}` : ""})` : `HTTP ${res.status}`);
  }
  return data as T;
}

type Paged<T> = { data: T[] };

/** Id de la cuenta de Instagram. IG_USER_ID si existe; si no, se busca en las cuentas que ve el bot. */
let cachedIgId: string | null = null;
export async function igUserId(): Promise<string> {
  // Id de @gamemate.es (no es secreto); IG_USER_ID permite cambiarlo sin tocar código
  return process.env.IG_USER_ID || IG_ACCOUNT_ID;
}

export async function discoverIgUserId(): Promise<string> {
  if (cachedIgId) return cachedIgId;
  const tries: (() => Promise<string | undefined>)[] = [
    async () => (await graph<Paged<{ id: string; username?: string }>>(`${BUSINESS_ID}/instagram_accounts`, { fields: "id,username" })).data.find((a) => a.username === "gamemate.es")?.id,
    async () => (await graph<Paged<{ id: string; username?: string }>>(`${BUSINESS_ID}/owned_instagram_accounts`, { fields: "id,username" })).data[0]?.id,
    async () => (await graph<Paged<{ instagram_business_account?: { id: string } }>>("me/accounts", { fields: "instagram_business_account" })).data.find((p) => p.instagram_business_account)?.instagram_business_account?.id,
    // Portfolios que ve el bot y sus cuentas de Instagram (propias o compartidas por un socio)
    async () => {
      const bs = await graph<Paged<{ id: string; instagram_accounts?: Paged<{ id: string; username?: string }>; owned_instagram_accounts?: Paged<{ id: string; username?: string }> }>>(
        "me/businesses", { fields: "id,instagram_accounts{id,username},owned_instagram_accounts{id,username}" });
      const all = bs.data.flatMap((b) => [...(b.instagram_accounts?.data ?? []), ...(b.owned_instagram_accounts?.data ?? [])]);
      return (all.find((a) => a.username === "gamemate.es") ?? all[0])?.id;
    },
  ];
  const errors: string[] = [];
  for (const t of tries) {
    try {
      const id = await t();
      if (id) return (cachedIgId = id);
    } catch (e) {
      errors.push(e instanceof Error ? e.message : String(e));
    }
  }
  // Diagnóstico: qué permisos tiene el token (sin mostrar el token)
  let perms = "";
  try {
    const p = await graph<Paged<{ permission: string; status: string }>>("me/permissions");
    perms = ` Permisos del token: ${p.data.filter((x) => x.status === "granted").map((x) => x.permission).join(", ") || "ninguno"}.`;
  } catch { /* sin diagnóstico */ }
  throw new IgError(`No encuentro la cuenta de Instagram del bot.${perms} ${errors.join(" · ")}`);
}

export type IgAccount = { id: string; username: string; followers_count?: number; media_count?: number; profile_picture_url?: string };
export async function getAccount(): Promise<IgAccount> {
  const id = await igUserId();
  return graph<IgAccount>(id, { fields: "id,username,followers_count,media_count,profile_picture_url" });
}

export type IgMedia = {
  id: string; caption?: string; media_type: string; media_product_type?: string; permalink: string;
  thumbnail_url?: string; media_url?: string; timestamp: string; like_count?: number; comments_count?: number;
};
export async function getRecentMedia(limit = 12): Promise<IgMedia[]> {
  const id = await igUserId();
  const r = await graph<Paged<IgMedia>>(`${id}/media`, {
    fields: "id,caption,media_type,media_product_type,permalink,thumbnail_url,media_url,timestamp,like_count,comments_count",
    limit: String(limit),
  });
  return r.data;
}

// Métricas de cada publicación. Si una no existe para ese tipo de publicación, Meta rechaza
// la petición entera, así que se prueba primero el lote completo y luego una a una.
const REEL_METRICS = ["views", "reach", "saved", "shares", "total_interactions", "ig_reels_avg_watch_time", "ig_reels_video_view_total_time"] as const;
export type IgMetrics = Partial<Record<(typeof REEL_METRICS)[number], number>>;

type InsightRow = { name: string; values?: { value: number }[]; total_value?: { value: number } };
function rowsToMetrics(rows: InsightRow[]): IgMetrics {
  const out: IgMetrics = {};
  for (const r of rows) {
    const v = r.total_value?.value ?? r.values?.[0]?.value;
    if (typeof v === "number") out[r.name as keyof IgMetrics] = v;
  }
  return out;
}

export async function getMediaMetrics(mediaId: string): Promise<{ metrics: IgMetrics; error?: string }> {
  try {
    const r = await graph<Paged<InsightRow>>(`${mediaId}/insights`, { metric: REEL_METRICS.join(",") });
    return { metrics: rowsToMetrics(r.data) };
  } catch (first) {
    const metrics: IgMetrics = {};
    await Promise.all(REEL_METRICS.map(async (m) => {
      try {
        const r = await graph<Paged<InsightRow>>(`${mediaId}/insights`, { metric: m });
        Object.assign(metrics, rowsToMetrics(r.data));
      } catch { /* esa métrica no aplica a esta publicación */ }
    }));
    return Object.keys(metrics).length ? { metrics } : { metrics, error: first instanceof Error ? first.message : String(first) };
  }
}

export type IgComment = { id: string; text: string; username?: string; timestamp: string; like_count?: number; replies?: { data: IgComment[] } };
export async function getComments(mediaId: string): Promise<IgComment[]> {
  const r = await graph<Paged<IgComment>>(`${mediaId}/comments`, {
    fields: "id,text,username,timestamp,like_count,replies{id,text,username,timestamp}",
    limit: "50",
  });
  return r.data;
}

/** Respuesta pública a un comentario. */
export async function replyToComment(commentId: string, message: string): Promise<void> {
  await graph(`${commentId}/replies`, { message }, { method: "POST" });
}

/** Respuesta privada (DM) a quien comentó: solo una por comentario y en los 7 días siguientes. */
export async function privateReply(commentId: string, text: string): Promise<void> {
  const id = await igUserId();
  await graph(`${id}/messages`, { recipient: JSON.stringify({ comment_id: commentId }), message: JSON.stringify({ text }) }, { method: "POST" });
}
