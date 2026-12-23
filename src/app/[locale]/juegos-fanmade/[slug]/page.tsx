import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ExternalLink, Play } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { Link } from "@/i18n/navigation";
import { PublicHeader } from "@/components/layout/public-header";
import { Footer } from "@/components/layout/footer";
import { JsonLd } from "@/components/json-ld";
import { FanVoteButton } from "@/components/fangames/vote-button";
import { NOINDEX, localeAlternates } from "@/lib/seo";
import { deleteFanGameAction } from "@/actions/fangames";
import {
  FAN_GENRES, FAN_DEV_STATUS, FAN_PLATFORMS, FAN_LANGUAGES, FAN_LOOKING_FOR, cld, isKey,
} from "@/lib/fangames";

export const dynamic = "force-dynamic";

type Params = Promise<{ locale: string; slug: string }>;

async function getGame(slug: string) {
  if (!/^[a-z0-9-]{1,90}$/.test(slug)) return null;
  return prisma.fanGame.findUnique({
    where: { slug },
    include: { creator: { select: { username: true, name: true } } },
  });
}

const label = <T extends object>(obj: T, k: string) => (isKey(obj, k) ? (obj[k] as string) : k);

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const g = await getGame(slug);
  if (!g) return { title: "Juego no encontrado", robots: NOINDEX };
  const kind = g.kind === "FANGAME" ? `fangame de ${g.basedOn}` : "juego indie";
  const title = `${g.title}: ${kind} (${label(FAN_GENRES, g.genre)})`;
  const description = `${g.tagline} ${label(FAN_DEV_STATUS, g.devStatus)}, para ${g.platforms.map((p) => label(FAN_PLATFORMS, p)).join(", ")}.`.slice(0, 160);
  const image = cld(g.coverUrl, "c_fill,w_1200,h_630,f_jpg,q_auto");
  return {
    title,
    description,
    alternates: localeAlternates("es", `/juegos-fanmade/${g.slug}`, { esOnly: true }),
    ...(g.status !== "APPROVED" && { robots: NOINDEX }),
    openGraph: { title, description, type: "website", images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function FanGamePage({ params, searchParams }: { params: Params; searchParams: Promise<{ enviado?: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const g = await getGame(slug);
  if (!g) notFound();

  const session = await auth();
  const isOwner = session?.user?.id === g.creatorId;
  const admin = g.status !== "APPROVED" || isOwner ? await isAdmin() : false;
  // Las fichas sin aprobar solo las ve su autor (y el admin)
  if (g.status !== "APPROVED" && !isOwner && !admin) notFound();
  const justSent = (await searchParams).enviado === "1";

  const author = g.creator.username ?? g.creator.name ?? "Anónimo";
  const links = [
    { href: g.itchUrl, label: "Jugar en itch.io", main: true },
    { href: g.gamejoltUrl, label: "Jugar en Game Jolt", main: true },
    { href: g.steamUrl, label: "Ver en Steam", main: true },
    { href: g.websiteUrl, label: "Web del juego", main: false },
    { href: g.discordUrl, label: "Discord de la comunidad", main: false },
  ].filter((l): l is { href: string; label: string; main: boolean } => !!l.href);

  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "VideoGame",
        name: g.title,
        description: g.tagline,
        image: cld(g.coverUrl, "c_fill,w_1200,h_675,f_jpg,q_auto"),
        url: `https://gamemate.es/es/juegos-fanmade/${g.slug}`,
        genre: label(FAN_GENRES, g.genre),
        gamePlatform: g.platforms.map((p) => label(FAN_PLATFORMS, p)),
        inLanguage: g.languages.filter((l) => l !== "other"),
        playMode: g.multiplayer ? ["SinglePlayer", "MultiPlayer"] : "SinglePlayer",
        author: { "@type": "Person", name: author },
        ...(g.trailerYoutubeId && { trailer: { "@type": "VideoObject", name: `Tráiler de ${g.title}`, thumbnailUrl: `https://i.ytimg.com/vi/${g.trailerYoutubeId}/hqdefault.jpg`, embedUrl: `https://www.youtube-nocookie.com/embed/${g.trailerYoutubeId}`, uploadDate: g.createdAt.toISOString() } }),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "GameMate", item: "https://gamemate.es/es" },
          { "@type": "ListItem", position: 2, name: "Juegos fanmade", item: "https://gamemate.es/es/juegos-fanmade" },
          { "@type": "ListItem", position: 3, name: g.title, item: `https://gamemate.es/es/juegos-fanmade/${g.slug}` },
        ],
      },
    ],
  };

  return (
    <div className="home min-h-screen flex flex-col">
      {g.status === "APPROVED" && <JsonLd data={ld} />}
      <PublicHeader />
      <main className="flex-1 home-section fan-detail">
        <nav aria-label="Migas de pan" className="game-crumbs">
          <Link href="/">GameMate</Link><span aria-hidden> / </span><Link href="/juegos-fanmade">Juegos fanmade</Link><span aria-hidden> / </span><span>{g.title}</span>
        </nav>

        {g.status !== "APPROVED" && (
          <div role="status" className={`fan-notice ${g.status === "REJECTED" ? "fan-notice--bad" : ""}`}>
            {g.status === "PENDING"
              ? (justSent ? "¡Recibido! Tu ficha está en revisión. Solo la ves tú hasta que la aprobemos; te avisaremos en tus notificaciones." : "En revisión: solo la ves tú hasta que la aprobemos.")
              : `No se ha aprobado${g.reviewNote ? `: ${g.reviewNote}` : "."}`}
          </div>
        )}

        <div className="fan-detail-top">
          <img className="fan-detail-cover" src={cld(g.coverUrl, "c_fill,w_1280,h_720,f_auto,q_auto")} alt={`Portada de ${g.title}`} width={1280} height={720} />
          <aside className="fan-detail-side">
            <p className="fan-detail-kind">{g.kind === "FANGAME" ? `Fangame de ${g.basedOn}` : "Juego indie"}</p>
            <h1 className="home-h1 fan-detail-h1">{g.title}</h1>
            <p className="home-lead">{g.tagline}</p>
            <div className="fan-detail-actions">
              {links.filter((l) => l.main).slice(0, 1).map((l) => (
                <a key={l.href} href={l.href} target="_blank" rel="ugc nofollow noopener" className="home-btn inline-flex items-center gap-2 justify-center">
                  {l.label} <ExternalLink className="w-4 h-4" aria-hidden />
                </a>
              ))}
              {g.status === "APPROVED" && !isOwner && (session ? <FanVoteButton gameId={g.id} votes={g.totalVotes} /> : (
                <Link href="/login" className="home-btn home-btn--ghost">Inicia sesión para votar · {g.totalVotes}</Link>
              ))}
            </div>
            <dl className="fan-facts">
              <div><dt>Género</dt><dd>{label(FAN_GENRES, g.genre)}</dd></div>
              <div><dt>Estado</dt><dd>{label(FAN_DEV_STATUS, g.devStatus)}</dd></div>
              <div><dt>Plataformas</dt><dd>{g.platforms.map((p) => label(FAN_PLATFORMS, p)).join(", ")}</dd></div>
              <div><dt>Idiomas</dt><dd>{g.languages.map((l) => label(FAN_LANGUAGES, l)).join(", ")}</dd></div>
              {g.engine && <div><dt>Motor</dt><dd>{g.engine}</dd></div>}
              <div><dt>Modo</dt><dd>{g.multiplayer ? "Un jugador y multijugador" : "Un jugador"}</dd></div>
              <div><dt>Autor</dt><dd>{author}</dd></div>
            </dl>
          </aside>
        </div>

        {g.lookingFor.length > 0 && (
          <p className="fan-looking"><strong>Busca gente para el proyecto:</strong> {g.lookingFor.map((k) => label(FAN_LOOKING_FOR, k)).join(" · ")}. Contacta desde sus enlaces.</p>
        )}

        <div className="fan-detail-grid">
          <section>
            <h2 className="home-h3">Sobre el juego</h2>
            <div className="fan-desc">
              {g.description.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
            </div>

            {g.trailerYoutubeId && (
              <>
                <h2 className="home-h3 mt-6">Tráiler</h2>
                {/* Miniatura con enlace en vez de reproductor incrustado: sin cookies de YouTube */}
                <a className="fan-trailer" href={`https://www.youtube.com/watch?v=${g.trailerYoutubeId}`} target="_blank" rel="noopener">
                  <img src={`https://i.ytimg.com/vi/${g.trailerYoutubeId}/hqdefault.jpg`} alt={`Tráiler de ${g.title}`} loading="lazy" />
                  <span className="fan-trailer-play"><Play className="w-7 h-7" aria-hidden /> Ver en YouTube</span>
                </a>
              </>
            )}

            {g.screenshots.length > 0 && (
              <>
                <h2 className="home-h3 mt-6">Capturas</h2>
                <ul className="fan-shots">
                  {g.screenshots.map((s, i) => (
                    <li key={s}>
                      <a href={cld(s, "f_auto,q_auto")} target="_blank" rel="noopener">
                        <img src={cld(s, "c_fill,w_640,h_360,f_auto,q_auto")} alt={`Captura ${i + 1} de ${g.title}`} loading="lazy" width={640} height={360} />
                      </a>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <aside>
            <h2 className="home-h3">Enlaces</h2>
            <ul className="fan-links">
              {links.map((l) => (
                <li key={l.href}>
                  <a href={l.href} target="_blank" rel="ugc nofollow noopener">{l.label} <ExternalLink className="w-3.5 h-3.5" aria-hidden /></a>
                </li>
              ))}
            </ul>
            <p className="fan-small">GameMate no aloja descargas: los enlaces llevan a las páginas del autor.{g.kind === "FANGAME" && " Este fangame no está afiliado a los titulares de la saga original."}</p>
            <p className="fan-small"><Link href="/contact" className="home-inline-link">Denunciar esta ficha</Link> (contenido que no es del autor, enlaces peligrosos o retirada por derechos).</p>
            {(isOwner || admin) && (
              <form action={deleteFanGameAction.bind(null, g.id)} className="mt-4">
                <button type="submit" className="text-xs text-red-400 hover:text-red-300 underline">Borrar esta ficha</button>
              </form>
            )}
          </aside>
        </div>

        <p className="mt-8"><Link href="/juegos-fanmade" className="home-inline-link">← Ver más juegos fanmade e indie</Link></p>
      </main>
      <Footer />
    </div>
  );
}
