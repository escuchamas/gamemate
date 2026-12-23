import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/navigation";
import { PublicHeader } from "@/components/layout/public-header";
import { Footer } from "@/components/layout/footer";
import { JsonLd, faqJsonLd } from "@/components/json-ld";
import { GuideBody, GuideFaq } from "@/components/guide-article";
import { FanGameCard } from "@/components/fangames/fan-game-card";
import { localeAlternates } from "@/lib/seo";
import { FAN_GENRES, isKey } from "@/lib/fangames";
import type { Guide } from "@/lib/guias";

// Portal de juegos fanmade e indie hechos por la comunidad.
export const metadata: Metadata = {
  alternates: localeAlternates("es", "/juegos-fanmade", { esOnly: true }),
  title: "Juegos fanmade e indie en español: descubre y publica el tuyo",
  description:
    "Fangames de Pokémon, Zelda o Undertale e indies hechos por la comunidad. Descubre juegos gratis, vota tus favoritos y publica el tuyo para encontrar jugadores y testers.",
};

export const dynamic = "force-dynamic";

const GUIDE: Guide = {
  slug: "juegos-fanmade", title: "", h1: "", description: "", updated: "2026-12-23", readMinutes: 3,
  body: [
    { type: "h2", text: "Publica tu fangame o tu indie" },
    { type: "p", text: "Si estás haciendo un juego, sea un fangame de tu saga favorita o un proyecto con mundo propio, aquí puedes darle una ficha con portada, capturas, tráiler y los enlaces donde se juega. La comunidad lo vota, y si buscas testers, artistas o gente para el multijugador, sale en tu ficha." },
    { type: "steps", items: [
      "Crea tu cuenta y pulsa «Publicar mi juego».",
      "Rellena la ficha: de qué va, género, estado, plataformas e idiomas.",
      "Sube la portada y unas capturas, y pega el enlace de itch.io, Game Jolt, Steam o tu web.",
      "Revisamos la ficha a mano y, en cuanto la aprobamos, aparece aquí y en Google.",
    ] },
    { type: "h2", text: "Qué juegos se pueden publicar" },
    { type: "list", items: [
      "Fangames gratuitos: sin vender nada basado en la saga original.",
      "Juegos indie propios, gratis o de pago, en cualquier estado: en desarrollo, demo o completo.",
      "Solo enlaces a páginas oficiales del juego. Nada de copias de juegos comerciales.",
      "Si eres titular de los derechos de una saga y quieres que retiremos una ficha, escríbenos y lo hacemos.",
    ] },
  ],
  faq: [
    { q: "¿Dónde puedo publicar mi fangame gratis?", a: "En GameMate puedes crear una ficha gratis para tu fangame o tu juego indie, con portada, capturas, tráiler y enlaces a itch.io, Game Jolt, Steam o tu web." },
    { q: "¿GameMate aloja las descargas?", a: "No. GameMate solo enlaza a la página oficial del juego. La descarga siempre es desde itch.io, Game Jolt, Steam o la web del creador." },
    { q: "¿Cómo consigo testers para mi juego?", a: "Al publicar la ficha marca que buscas testers. Saldrá como etiqueta en tu juego y la gente podrá contactar contigo desde tus enlaces o el Discord de la comunidad." },
  ],
};

type SP = Promise<{ tipo?: string; genero?: string; orden?: string }>;

export default async function FanGamesPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: SP }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const tipo = sp.tipo === "fangame" ? "FANGAME" : sp.tipo === "indie" ? "INDIE" : undefined;
  const genero = isKey(FAN_GENRES, sp.genero) ? sp.genero : undefined;
  const orden = sp.orden === "nuevos" ? "nuevos" : "votados";

  const games = await prisma.fanGame.findMany({
    where: { status: "APPROVED", ...(tipo && { kind: tipo }), ...(genero && { genre: genero }) },
    orderBy: orden === "nuevos" ? { approvedAt: "desc" } : [{ totalVotes: "desc" }, { approvedAt: "desc" }],
    take: 48,
    select: { slug: true, title: true, tagline: true, coverUrl: true, kind: true, basedOn: true, genre: true, devStatus: true, lookingFor: true, totalVotes: true },
  }).catch(() => []);

  const q = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { tipo: sp.tipo, genero, orden: orden === "nuevos" ? "nuevos" : undefined, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/juegos-fanmade?${s}` : "/juegos-fanmade";
  };
  const chip = (active: boolean) => `fan-chip${active ? " fan-chip--on" : ""}`;

  return (
    <div className="home min-h-screen flex flex-col">
      <JsonLd data={faqJsonLd(GUIDE.faq)} />
      <JsonLd data={{
        "@context": "https://schema.org", "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "GameMate", item: "https://gamemate.es/es" },
          { "@type": "ListItem", position: 2, name: "Juegos fanmade", item: "https://gamemate.es/es/juegos-fanmade" },
        ],
      }} />
      <PublicHeader />
      <main className="flex-1 home-section">
        <nav aria-label="Migas de pan" className="game-crumbs"><Link href="/">GameMate</Link><span aria-hidden> / </span><span>Juegos fanmade</span></nav>
        <div className="fan-hero">
          <div>
            <h1 className="home-h1 fan-h1">Juegos fanmade e indie hechos por la comunidad</h1>
            <p className="home-lead">Fangames, demos e indies en español. Descubre algo distinto, vota tus favoritos o publica el tuyo para encontrar jugadores y testers.</p>
          </div>
          <Link href="/publicar-juego" className="home-btn">Publicar mi juego</Link>
        </div>

        <div className="fan-filters" role="navigation" aria-label="Filtrar juegos">
          <Link href={q({ tipo: undefined })} className={chip(!tipo)}>Todos</Link>
          <Link href={q({ tipo: "fangame" })} className={chip(tipo === "FANGAME")}>Fangames</Link>
          <Link href={q({ tipo: "indie" })} className={chip(tipo === "INDIE")}>Indies</Link>
          <span className="fan-filters-sep" aria-hidden />
          {Object.entries(FAN_GENRES).filter(([k]) => k !== "OTHER").map(([k, l]) => (
            <Link key={k} href={q({ genero: genero === k ? undefined : k })} className={chip(genero === k)}>{l}</Link>
          ))}
          <span className="fan-filters-sep" aria-hidden />
          <Link href={q({ orden: undefined })} className={chip(orden === "votados")}>Más votados</Link>
          <Link href={q({ orden: "nuevos" })} className={chip(orden === "nuevos")}>Nuevos</Link>
        </div>

        {games.length > 0 ? (
          <ul className="fan-grid">
            {games.map((g) => <li key={g.slug}><FanGameCard g={g} /></li>)}
          </ul>
        ) : (
          <div className="fan-empty">
            <p className="home-h3">{tipo || genero ? "Todavía no hay juegos con estos filtros" : "El portal acaba de abrir"}</p>
            <p className="home-p">Sé de los primeros: publica tu fangame o tu indie y sale aquí arriba del todo.</p>
            <Link href="/publicar-juego" className="home-btn home-btn--small">Publicar mi juego</Link>
          </div>
        )}

        <div className="guide-wrap">
          <GuideBody guide={GUIDE} />
          <GuideFaq faq={GUIDE.faq} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
