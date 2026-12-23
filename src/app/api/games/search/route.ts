import { NextResponse } from "next/server";
import { searchGames } from "@/lib/igdb";

// Buscador del catálogo para «Mis juegos». La CDN guarda cada búsqueda un día.
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 60);
  if (q.length < 2) return NextResponse.json({ results: [] });
  try {
    const results = await searchGames(q);
    return NextResponse.json({ results }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch (e) {
    console.error("igdb search", e);
    return NextResponse.json({ error: "No se pudo buscar ahora mismo. Inténtalo en un momento." }, { status: 502 });
  }
}
