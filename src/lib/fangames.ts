// Juegos fanmade e indie: etiquetas, validación de enlaces e imágenes.
// Sin "use server": lo usan páginas, componentes de cliente y acciones.

export const FAN_KINDS = { FANGAME: "Fangame", INDIE: "Indie" } as const;

export const FAN_GENRES = {
  RPG: "RPG",
  PLATFORMS: "Plataformas",
  ADVENTURE: "Aventura",
  ACTION: "Acción",
  HORROR: "Terror",
  PUZZLE: "Puzles",
  STRATEGY: "Estrategia",
  SHOOTER: "Shooter",
  SIMULATION: "Simulación",
  VISUAL_NOVEL: "Novela visual",
  METROIDVANIA: "Metroidvania",
  ROGUELIKE: "Roguelike",
  CARDS: "Cartas",
  OTHER: "Otro",
} as const;

export const FAN_DEV_STATUS = { DEV: "En desarrollo", DEMO: "Demo jugable", RELEASED: "Completo" } as const;

export const FAN_PLATFORMS = { WINDOWS: "Windows", MAC: "Mac", LINUX: "Linux", ANDROID: "Android", WEB: "Navegador" } as const;

export const FAN_LANGUAGES = { es: "Español", en: "Inglés", other: "Otros idiomas" } as const;

export const FAN_LOOKING_FOR = {
  TESTERS: "Testers",
  PLAYERS: "Jugadores",
  ARTISTS: "Artistas",
  MUSIC: "Música y sonido",
  CODE: "Programación",
  TRANSLATION: "Traducción",
} as const;

export const FAN_ENGINES = ["RPG Maker", "Pokémon Essentials", "Godot", "Unity", "Unreal Engine", "GameMaker", "Construct", "Ren'Py", "Pico-8", "Scratch"];

// Sagas con más fangames: alimentan sugerencias y, con fichas suficientes, sus propias páginas
export const FAN_FRANCHISES = ["Pokémon", "Zelda", "Mario", "Sonic", "Undertale", "Five Nights at Freddy's", "Metroid", "Final Fantasy", "Kirby", "Minecraft"];

export type Key<T> = Extract<keyof T, string>;
export const isKey = <T extends object>(obj: T, k: unknown): k is Key<T> => typeof k === "string" && Object.prototype.hasOwnProperty.call(obj, k);

// ─── Imágenes (Cloudinary del proyecto) ─────────────────────────────────────
export const CLOUDINARY_PREFIX = "https://res.cloudinary.com/dingonhnt/image/upload/";
export const isOurImage = (u: unknown): u is string =>
  typeof u === "string" && u.length <= 400 && u.startsWith(CLOUDINARY_PREFIX) && !/[\s"'<>]/.test(u);

// Tamaño servido: Cloudinary recorta y comprime al vuelo
export function cld(url: string, t: string): string {
  return url.startsWith(CLOUDINARY_PREFIX) ? url.replace(CLOUDINARY_PREFIX, `${CLOUDINARY_PREFIX}${t}/`) : url;
}

// ─── Enlaces ────────────────────────────────────────────────────────────────
function parseHttps(raw: string): URL | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" || u.username || u.password) return null;
    return u;
  } catch {
    return null;
  }
}
const hostIs = (u: URL, ...hosts: string[]) => hosts.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`));

// Cada campo solo acepta su web, para que nadie cuele otra cosa en «Steam»
export const LINK_RULES = {
  itchUrl: { label: "itch.io", ok: (u: URL) => hostIs(u, "itch.io") },
  gamejoltUrl: { label: "Game Jolt", ok: (u: URL) => hostIs(u, "gamejolt.com") },
  steamUrl: { label: "Steam", ok: (u: URL) => u.hostname === "store.steampowered.com" },
  discordUrl: { label: "Discord", ok: (u: URL) => hostIs(u, "discord.gg", "discord.com") },
  websiteUrl: { label: "web", ok: () => true },
} as const;

export function checkLink(field: keyof typeof LINK_RULES, raw: string): { url?: string; error?: string } {
  if (!raw.trim()) return {};
  const u = parseHttps(raw);
  const rule = LINK_RULES[field];
  if (!u || !rule.ok(u)) return { error: `El enlace de ${rule.label} no es válido (tiene que empezar por https://)` };
  if (u.href.length > 300) return { error: `El enlace de ${rule.label} es demasiado largo` };
  return { url: u.href };
}

// Acepta youtube.com/watch?v=, youtu.be/, /shorts/ y /embed/
export function youtubeId(raw: string): string | null {
  const u = parseHttps(raw);
  if (!u) return null;
  let id: string | null = null;
  if (u.hostname === "youtu.be") id = u.pathname.slice(1);
  else if (hostIs(u, "youtube.com")) {
    id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1] ?? null;
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

export function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/g, "") || "juego";
}

export function spanishDate(): string {
  return new Date().toLocaleDateString("es-ES", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" })
    .split("/").reverse().join("-");
}
