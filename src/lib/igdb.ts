// Catálogo de juegos de IGDB (Twitch). Solo servidor: usa el secreto.
// Datos y portadas: IGDB.com, con atribución visible donde se muestran.

export type CatalogResult = { igdbId: number; name: string; coverImageId: string | null; year: number | null; genres: string[] };

// trim: al pegar en Vercel se cuelan espacios o saltos de línea
const ID = process.env.IGDB_CLIENT_ID?.trim();
const SECRET = process.env.IGDB_CLIENT_SECRET?.trim();

// Token de aplicación (dura ~60 días): se guarda en memoria del proceso
let token: { value: string; exp: number } | null = null;

async function getToken(): Promise<string> {
  if (token && token.exp > Date.now() + 60_000) return token.value;
  if (!ID || !SECRET) throw new Error("IGDB no configurado");
  const body = new URLSearchParams({ client_id: ID, client_secret: SECRET, grant_type: "client_credentials" });
  const res = await fetch("https://id.twitch.tv/oauth2/token", { method: "POST", body, cache: "no-store" });
  if (!res.ok) throw new Error(`Twitch token ${res.status}`);
  const d = (await res.json()) as { access_token: string; expires_in: number };
  token = { value: d.access_token, exp: Date.now() + d.expires_in * 1000 };
  return token.value;
}

async function igdb<T>(endpoint: string, query: string, retry = true): Promise<T> {
  const res = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
    method: "POST",
    headers: { "Client-ID": ID ?? "", Authorization: `Bearer ${await getToken()}`, "Content-Type": "text/plain" },
    body: query,
    cache: "no-store",
  });
  if (res.status === 401 && retry) { token = null; return igdb<T>(endpoint, query, false); }
  if (!res.ok) throw new Error(`IGDB ${res.status}`);
  return (await res.json()) as T;
}

type Raw = { id: number; name: string; first_release_date?: number; cover?: { image_id: string }; genres?: { name: string }[]; total_rating_count?: number };

const toResult = (g: Raw): CatalogResult => ({
  igdbId: g.id,
  name: g.name.slice(0, 200),
  coverImageId: g.cover?.image_id && /^[a-z0-9]{1,40}$/.test(g.cover.image_id) ? g.cover.image_id : null,
  year: g.first_release_date ? new Date(g.first_release_date * 1000).getUTCFullYear() : null,
  genres: (g.genres ?? []).map((x) => x.name).slice(0, 4),
});

const FIELDS = "fields name,first_release_date,cover.image_id,genres.name,total_rating_count;";
// Sin versiones/ediciones duplicadas ni contenido erótico (tema 42), y sin
// DLC, expansiones, packs, mods, episodios, temporadas, actualizaciones ni ports
const SAFE = "version_parent = null & themes != (42) & game_type != (1,2,3,5,6,7,11,13,14)";

export async function searchGames(q: string): Promise<CatalogResult[]> {
  const clean = q.replace(/["\\;]/g, " ").trim().slice(0, 60);
  if (clean.length < 2) return [];
  // El buscador de IGDB falla con algunos títulos (p. ej. «pokemon infinite fusion»), así que
  // se combina con «el nombre contiene…», también con la tilde de Pokémon
  const variants = [...new Set([clean, clean.replace(/pokemon/gi, "Pokémon")])];
  const queries = [
    igdb<Raw[]>("games", `search "${clean}"; ${FIELDS} where ${SAFE}; limit 20;`),
    ...variants.map((v) => igdb<Raw[]>("games", `${FIELDS} where name ~ *"${v}"* & ${SAFE}; sort total_rating_count desc; limit 20;`)),
  ];
  const settled = await Promise.allSettled(queries);
  if (settled.every((r) => r.status === "rejected")) throw (settled[0] as PromiseRejectedResult).reason;
  const seen = new Set<number>();
  const rows = settled.flatMap((r) => (r.status === "fulfilled" ? r.value : [])).filter((g) => !seen.has(g.id) && seen.add(g.id));
  // Orden: nombre exacto, luego empieza igual, luego más valorado (popularidad); sin portada al final
  const norm = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const nq = norm(clean);
  const score = (g: Raw) =>
    (norm(g.name) === nq ? 1e7 : norm(g.name).startsWith(nq) ? 1e6 : 0) + (g.total_rating_count ?? 0) + (g.cover ? 0 : -1e8);
  return rows.sort((a, b) => score(b) - score(a)).slice(0, 12).map(toResult);
}

export async function getGame(igdbId: number): Promise<CatalogResult | null> {
  if (!Number.isInteger(igdbId) || igdbId <= 0) return null;
  const rows = await igdb<Raw[]>("games", `${FIELDS} where id = ${igdbId} & ${SAFE}; limit 1;`);
  return rows[0] ? toResult(rows[0]) : null;
}
