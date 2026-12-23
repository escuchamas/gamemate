// Utilidades del catálogo que también usa el navegador (sin secretos).

// Tamaños de IGDB: cover_small 90x128, cover_big 264x374, 720p, 1080p
export function igdbCover(imageId: string | null | undefined, size: "cover_small" | "cover_big" | "720p" = "cover_big"): string | null {
  return imageId ? `https://images.igdb.com/igdb/image/upload/t_${size}/${imageId}.jpg` : null;
}

export const MAX_USER_GAMES = 12;

export const VOICE_PREFS = {
  REQUIRED: { label: "Voz obligatoria", desc: "Siempre quiero chat de voz" },
  PREFERRED: { label: "Voz preferida", desc: "Chat de voz si es posible" },
  NO_VOICE: { label: "Sin voz", desc: "Sin chat de voz" },
  ANY: { label: "Sin preferencia", desc: "Me da igual" },
} as const;

export const GOALS = {
  TRYHARD: { label: "Tryhard", desc: "A ganar y a subir" },
  CASUAL: { label: "Casual", desc: "Pasarlo bien sin presión" },
  LEARNING: { label: "Aprendizaje", desc: "Mejorar y que me enseñen" },
  SOCIAL: { label: "Social", desc: "Conocer gente" },
} as const;

export const LEVELS = ["Principiante", "Intermedio", "Avanzado", "Experto"] as const;
