import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { SITE_URL as BASE } from "@/lib/seo";
import { GUIAS } from "@/lib/guias";

// Se regenera cada hora para incluir servidores y parties nuevas
export const revalidate = 3600;

type Freq = MetadataRoute.Sitemap[number]["changeFrequency"];

// Páginas con versión en ambos idiomas
const bilingualRoutes: { path: string; priority: number; freq: Freq }[] = [
  { path: "", priority: 1.0, freq: "weekly" },
  { path: "/donations", priority: 0.4, freq: "monthly" },
];

// Páginas cuyo contenido solo existe en español (su canonical es /es/...)
const spanishRoutes: { path: string; priority: number; freq: Freq }[] = [
  { path: "/minecraft", priority: 0.9, freq: "daily" },
  { path: "/league-of-legends", priority: 0.9, freq: "daily" },
  { path: "/project-zomboid", priority: 0.9, freq: "daily" },
  { path: "/league-of-legends/buscar-duo", priority: 0.9, freq: "daily" },
  { path: "/pokemon", priority: 0.9, freq: "daily" },
  { path: "/ver-series-y-anime", priority: 0.9, freq: "daily" },
  { path: "/juegos-fanmade", priority: 0.9, freq: "daily" },
  { path: "/guias", priority: 0.7, freq: "weekly" },
  { path: "/servers", priority: 0.8, freq: "daily" },
  { path: "/publicar-servidor", priority: 0.8, freq: "monthly" },
  { path: "/que-es-gamemate", priority: 0.7, freq: "monthly" },
  { path: "/planos/villa-moderna", priority: 0.7, freq: "monthly" },
  { path: "/contact", priority: 0.3, freq: "yearly" },
  { path: "/privacy", priority: 0.2, freq: "yearly" },
  { path: "/cookies", priority: 0.2, freq: "yearly" },
  { path: "/legal", priority: 0.2, freq: "yearly" },
  { path: "/terms", priority: 0.2, freq: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];

  for (const r of bilingualRoutes) {
    const languages = { es: `${BASE}/es${r.path}`, en: `${BASE}/en${r.path}` };
    for (const url of Object.values(languages)) {
      entries.push({ url, changeFrequency: r.freq, priority: r.priority, alternates: { languages } });
    }
  }

  for (const r of spanishRoutes) {
    entries.push({ url: `${BASE}/es${r.path}`, changeFrequency: r.freq, priority: r.priority });
  }

  // Guías: lastmod = fecha real de su última actualización
  for (const g of GUIAS) {
    entries.push({ url: `${BASE}/es/guias/${g.slug}`, lastModified: new Date(g.updated), changeFrequency: "monthly", priority: 0.7 });
  }

  // Contenido dinámico: si la BD falla, el sitemap estático sigue sirviéndose
  try {
    const [servers, parties] = await Promise.all([
      prisma.gameServer.findMany({ select: { id: true, createdAt: true }, orderBy: { totalVotes: "desc" }, take: 500 }),
      prisma.party.findMany({
        where: {
          status: { in: ["OPEN", "FULL", "IN_GAME"] },
          NOT: { creator: { email: { endsWith: "@gamemate-demo.fake" } } },
        },
        select: { id: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        take: 500,
      }),
    ]);

    for (const s of servers) {
      entries.push({ url: `${BASE}/es/servers/${s.id}`, lastModified: s.createdAt, changeFrequency: "weekly", priority: 0.6 });
    }
    // Juegos fanmade: solo los aprobados (los demás son noindex)
    const fanGames = await prisma.fanGame
      .findMany({ where: { status: "APPROVED" }, select: { slug: true, updatedAt: true }, orderBy: { totalVotes: "desc" }, take: 1000 })
      .catch(() => []); // un fallo aquí no debe vaciar servidores y parties
    for (const g of fanGames) {
      entries.push({ url: `${BASE}/es/juegos-fanmade/${g.slug}`, lastModified: g.updatedAt, changeFrequency: "weekly", priority: 0.7 });
    }
    for (const p of parties) {
      entries.push({ url: `${BASE}/es/parties/${p.id}`, lastModified: p.createdAt, changeFrequency: "daily", priority: 0.5 });
    }
  } catch (e) {
    console.error("sitemap: no se pudo leer la BD", e);
  }

  return entries;
}
