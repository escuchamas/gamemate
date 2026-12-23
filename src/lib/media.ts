// Catálogo de series y anime para las parties de «ver juntos».
// - Anime: AniList (GraphQL, sin clave). Uso permitido mientras los ingresos no
//   pasen de 150 $/mes; nada de volcar el catálogo entero.
// - Series: TVmaze (REST, sin clave, CC BY-SA): hay que citar y enlazar tvmaze.com.
// Solo se llama desde el servidor. Las portadas se enlazan desde sus CDN.

export type MediaKind = "ANIME" | "SERIES";
export type MediaSource = "anilist" | "tvmaze";

export type MediaResult = {
  source: MediaSource;
  externalId: string;
  kind: MediaKind;
  title: string;
  titleAlt: string | null;
  posterUrl: string | null;
  year: number | null;
  episodes: number | null;
  seasons: number | null;
};

const ANILIST = "https://graphql.anilist.co";
const TVMAZE = "https://api.tvmaze.com";
const UA = { "User-Agent": "GameMate (gamemate.es)" };

const MEDIA_FIELDS = `id title { romaji english } coverImage { large } seasonYear startDate { year } episodes`;

type AniMedia = {
  id: number;
  title: { romaji: string | null; english: string | null };
  coverImage: { large: string | null } | null;
  seasonYear: number | null;
  startDate: { year: number | null } | null;
  episodes: number | null;
};

// Títulos siempre en alfabeto latino: inglés o romaji. Si solo hubiera el título
// en japonés (kanji/kana), el anime no se muestra.
const LATIN = /^[\p{Script=Latin}\p{N}\p{P}\p{S}\s]+$/u;

const fromAni = (m: AniMedia): MediaResult | null => {
  const main = [m.title.english, m.title.romaji].find((t) => t && LATIN.test(t));
  if (!main) return null;
  const alt = m.title.romaji && m.title.romaji !== main && LATIN.test(m.title.romaji) ? m.title.romaji : null;
  return {
    source: "anilist", externalId: String(m.id), kind: "ANIME",
    title: main, titleAlt: alt, posterUrl: m.coverImage?.large ?? null,
    year: m.seasonYear ?? m.startDate?.year ?? null, episodes: m.episodes ?? null, seasons: null,
  };
};

async function anilist<T>(query: string, variables: Record<string, unknown>): Promise<T | null> {
  const res = await fetch(ANILIST, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...UA },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { data?: T };
  return json.data ?? null;
}

type MazeShow = {
  id: number;
  name: string;
  premiered: string | null;
  image: { medium: string | null; original: string | null } | null;
  _embedded?: { seasons?: unknown[]; episodes?: unknown[] };
};

const fromMaze = (s: MazeShow): MediaResult => ({
  source: "tvmaze", externalId: String(s.id), kind: "SERIES",
  title: s.name, titleAlt: null,
  posterUrl: s.image?.medium?.replace(/^http:/, "https:") ?? null,
  year: s.premiered ? Number(s.premiered.slice(0, 4)) : null,
  episodes: s._embedded?.episodes?.length ?? null,
  seasons: s._embedded?.seasons?.length ?? null,
});

/** Búsqueda por texto (máx. 10 resultados). Sin contenido para adultos. */
export async function searchMedia(kind: MediaKind, q: string): Promise<MediaResult[]> {
  if (kind === "ANIME") {
    const data = await anilist<{ Page: { media: AniMedia[] } }>(
      `query ($q: String) { Page(perPage: 10) { media(search: $q, type: ANIME, isAdult: false, sort: SEARCH_MATCH) { ${MEDIA_FIELDS} } } }`,
      { q },
    );
    return (data?.Page.media ?? []).map(fromAni).filter((x): x is MediaResult => x !== null);
  }
  const res = await fetch(`${TVMAZE}/search/shows?q=${encodeURIComponent(q)}`, { headers: UA, signal: AbortSignal.timeout(8000) });
  if (!res.ok) return [];
  const rows = (await res.json()) as { show: MazeShow }[];
  return rows.slice(0, 10).map((r) => fromMaze(r.show));
}

/** Ficha de un título por su id en la fuente (para guardarlo al crear la party). */
export async function getMedia(source: MediaSource, externalId: string): Promise<MediaResult | null> {
  if (!/^\d{1,10}$/.test(externalId)) return null;
  if (source === "anilist") {
    const data = await anilist<{ Media: AniMedia | null }>(
      `query ($id: Int) { Media(id: $id, type: ANIME, isAdult: false) { ${MEDIA_FIELDS} } }`,
      { id: Number(externalId) },
    );
    return data?.Media ? fromAni(data.Media) : null; // null también si no hay título latino
  }
  if (source === "tvmaze") {
    const res = await fetch(`${TVMAZE}/shows/${externalId}?embed[]=seasons&embed[]=episodes`, { headers: UA, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    return fromMaze((await res.json()) as MazeShow);
  }
  return null;
}

export const MEDIA_CREDITS = {
  anilist: { name: "AniList", url: "https://anilist.co" },
  tvmaze: { name: "TVmaze", url: "https://www.tvmaze.com", license: "CC BY-SA" },
} as const;
