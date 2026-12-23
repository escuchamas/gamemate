import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/navigation";
import { PublicHeader } from "@/components/layout/public-header";
import { Footer } from "@/components/layout/footer";
import { GameHero } from "@/components/game-hero";
import { JsonLd, faqJsonLd } from "@/components/json-ld";
import { GuideBody, GuideFaq } from "@/components/guide-article";
import { localeAlternates } from "@/lib/seo";
import type { Guide } from "@/lib/guias";

// Página de las parties de «ver juntos»: series y anime en grupo.
export const metadata: Metadata = {
  alternates: localeAlternates("es", "/ver-series-y-anime", { esOnly: true }),
  title: "Ver anime y series en grupo: comenta cada capítulo",
  description:
    "Busca gente para ver anime y series en grupo y comentar cada capítulo sin spoilers. Crea una party, elige el título y el ritmo, y encuentra compañeros en español.",
};

export const revalidate = 300;

const GUIDE: Guide = {
  slug: "ver-juntos", title: "", h1: "", description: "", updated: "2026-12-23", readMinutes: 4,
  body: [
    { type: "p", text: "Ver una serie sola está bien, pero lo mejor llega después del capítulo: comentar ese giro que nadie vio venir, montar teorías y ver a otro sufrir lo mismo que tú. Una party de «ver juntos» es eso: un grupo pequeño que ve la misma serie o el mismo anime al mismo ritmo y lo comenta en su chat." },
    { type: "h2", text: "Cómo funciona una party de ver juntos" },
    { type: "steps", items: [
      "Eliges si es anime o serie y buscas el título: sale con su portada.",
      "Marcas el ritmo (un capítulo al día, dos por semana, maratón de fin de semana…) y las normas. «Cero spoilers» va siempre incluida.",
      "Se une gente de tu nivel de conocimiento: primera vez, re-visionado o fans del lore.",
      "Cada uno ve el capítulo en su plataforma legal y lo comentáis en el chat de la party. El progreso se marca por partes de la temporada.",
    ] },
    { type: "h2", text: "Normas para que nadie acabe odiando a nadie" },
    { type: "list", items: [
      "Spoilers: solo se habla hasta el último capítulo que ha visto todo el grupo.",
      "Quien ya conozca la historia (manga, novela, otra temporada) lo dice al entrar y se calla lo que sabe.",
      "Si te retrasas, avisa: es mejor esperar un día que destrozarle el final a alguien.",
      "Versión original o doblada: decidlo al principio, cambia mucho la conversación.",
    ] },
    { type: "h2", text: "¿Ver a la vez o cada uno a su ritmo?" },
    { type: "p", text: "Las dos formas funcionan. Si quedáis a una hora, podéis estar en llamada y darle al play a la vez con una cuenta atrás. Si no coincidís en horario, cada uno ve el capítulo cuando puede y el chat se abre cuando todos lo han visto. Lo importante es que el ritmo esté escrito en la party para que todos sepan a qué se apuntan." },
  ],
  faq: [
    { q: "¿Dónde puedo encontrar gente para ver anime en grupo?", a: "En GameMate puedes crear una party de «ver series y anime», elegir el título, el ritmo y las normas, y esperar a que se una gente, o unirte a una que ya esté abierta." },
    { q: "¿GameMate tiene los capítulos?", a: "No. GameMate solo organiza el grupo y el chat. Cada persona ve los capítulos en la plataforma legal que tenga, y no se permite compartir enlaces piratas." },
    { q: "¿Cómo evito los spoilers?", a: "Todas las parties de ver juntos incluyen la norma de cero spoilers: solo se comenta hasta el último capítulo que ha visto todo el grupo, y el progreso de la party indica por dónde vais." },
  ],
};

export default async function VerSeriesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const parties = await prisma.party.findMany({
    where: { game: "WATCH", status: "OPEN", mediaId: { not: null } },
    orderBy: { createdAt: "desc" },
    take: 8,
    select: { id: true, name: true, maxPlayers: true, watchPace: true, media: { select: { title: true, posterUrl: true } }, _count: { select: { members: true } } },
  }).catch(() => []);

  return (
    <div className="home min-h-screen flex flex-col">
      <JsonLd data={faqJsonLd(GUIDE.faq)} />
      <PublicHeader />
      <main className="flex-1 home-section guide-wrap">
        <GameHero
          img="/games/ver-juntos.jpg"
          alt="Una pantalla con un capítulo y bocadillos de chat comentándolo"
          title="Ver anime y series en grupo"
          crumbs={[{ name: "Ver series y anime", path: "/ver-series-y-anime" }]}
        />
        <p className="home-lead">Crea una party, elige el anime o la serie y el ritmo, y comenta cada capítulo con gente que va justo por donde tú. Sin spoilers.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/parties/new" className="home-btn">Crear party para ver algo</Link>
          <Link href="/parties?game=WATCH" className="home-btn home-btn--ghost">Ver parties abiertas</Link>
        </div>

        {parties.length > 0 && (
          <section className="mt-6">
            <h2 className="home-h3">Viendo ahora mismo</h2>
            <ul className="watch-grid">
              {parties.map((p) => (
                <li key={p.id}>
                  <Link href={`/parties/${p.id}`} className="watch-card">
                    {p.media?.posterUrl && <img src={p.media.posterUrl} alt={`Portada de ${p.media.title}`} loading="lazy" />}
                    <span className="watch-card-title">{p.media?.title}</span>
                    <span className="watch-card-meta">{p._count.members}/{p.maxPlayers}{p.watchPace ? ` · ${p.watchPace}` : ""}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <GuideBody guide={GUIDE} />
        <GuideFaq faq={GUIDE.faq} />
        <p className="guide-more">
          Datos de anime: <a href="https://anilist.co" target="_blank" rel="noopener" className="home-inline-link">AniList</a>.
          {" "}Datos de series: <a href="https://www.tvmaze.com" target="_blank" rel="noopener" className="home-inline-link">TVmaze</a>, con licencia CC BY-SA.
          {" "}Las portadas y los títulos pertenecen a sus propietarios.
        </p>
      </main>
      <Footer />
    </div>
  );
}
