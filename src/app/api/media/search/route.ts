import { searchMedia, type MediaKind } from "@/lib/media";

// Buscador del asistente de «ver juntos». Datos públicos: la CDN de Vercel guarda
// cada búsqueda un día para no gastar las cuotas de AniList y TVmaze.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim().slice(0, 80);
  const kind = searchParams.get("kind") === "SERIES" ? "SERIES" : ("ANIME" as MediaKind);
  if (q.length < 2) return Response.json({ results: [] });
  try {
    const results = await searchMedia(kind, q);
    return Response.json(
      { results },
      { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } },
    );
  } catch {
    return Response.json({ results: [], error: "El catálogo no responde, prueba en un momento." }, { status: 502 });
  }
}
