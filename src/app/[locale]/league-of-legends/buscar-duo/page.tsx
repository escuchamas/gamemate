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

// Página para la búsqueda «buscar duo lol»: guía útil + parties de duo reales.
export const metadata: Metadata = {
  alternates: localeAlternates("es", "/league-of-legends/buscar-duo", { esOnly: true }),
  title: "Buscar duo LoL: encuentra pareja para ranked en EUW",
  description:
    "Busca duo para LoL en español: parejas por rango y rol para ranked solo/duo, flex o normales en EUW. Consejos para elegir buen duo y parties abiertas ahora.",
};

export const revalidate = 300;

const GUIDE: Guide = {
  slug: "buscar-duo",
  title: "", h1: "", description: "", updated: "2026-12-23", readMinutes: 5,
  body: [
    { type: "p", text: "Hacer duo en League of Legends cambia la experiencia: alguien en quien confiar en las peleas, llamadas por voz y menos partidas tiradas por falta de comunicación. Pero un mal duo es peor que jugar solo. Esto es lo que conviene mirar antes de hacer cola juntos." },
    { type: "h2", text: "Elige el duo por roles, no solo por rango" },
    { type: "list", items: [
      "ADC + support: la pareja clásica. Pasáis toda la fase de líneas juntos, así que la coordinación se nota desde el minuto uno.",
      "Jungla + mid: el jungla puede preparar las rotaciones con el mid y entrar a las peleas por la parte central del mapa.",
      "Jungla + top o jungla + support: muy buenas para controlar objetivos (heraldo, dragones) si os coordináis.",
      "Dos mains del mismo rol: funciona, pero tocará turnarse o que uno juegue su secundario.",
    ] },
    { type: "h2", text: "Rango compatible" },
    { type: "p", text: "Riot limita qué rangos pueden jugar clasificatoria solo/duo juntos, y las restricciones son más estrictas cuanto más alto es el rango. Además, jugar con alguien muy por encima o muy por debajo de tu nivel no ayuda a ninguno de los dos. En GameMate cada party de LoL indica su rango mínimo y máximo; aun así, revisad las reglas de duo vigentes en el soporte de Riot antes de la primera partida." },
    { type: "h2", text: "Solo/duo, flex o normales" },
    { type: "list", items: [
      "Solo/duo: la cola clasificatoria principal, solo para dos personas como máximo.",
      "Flex: admite grupos de varios tamaños, ideal para jugar con tres, cuatro o cinco amigos.",
      "Normales y ARAM: la mejor forma de probar a alguien antes de jugar ranked juntos.",
    ] },
    { type: "h2", text: "Antes de la primera ranked" },
    { type: "steps", items: [
      "Jugad un par de normales o ARAM para ver si os entendéis.",
      "Acordad si usaréis voz (Discord) y a qué hora soléis jugar.",
      "Hablad de cómo os tomáis las derrotas: quien pide rendirse al minuto 15 o culpa al otro de cada muerte no va a mejorar en la siguiente.",
      "Si encaja, quedad para la siguiente sesión antes de desconectaros.",
    ] },
  ],
  faq: [
    { q: "¿Cómo encuentro duo para LoL en español?", a: "En GameMate puedes unirte a parties de League of Legends filtradas por rango, rol y nivel, o crear la tuya indicando qué buscas. Todo en español y en EUW." },
    { q: "¿Cuál es la mejor combinación de duo en LoL?", a: "ADC y support es la más habitual porque comparten línea, pero jungla con mid o con top también funciona muy bien para controlar el mapa y los objetivos." },
    { q: "¿Puedo hacer duo con alguien de otro rango?", a: "Depende de la diferencia: Riot limita los rangos que pueden jugar solo/duo juntos, con reglas más estrictas en los rangos altos. En flex y normales no hay esa restricción." },
  ],
};

const RANK: Record<string, string> = { IRON: "Hierro", BRONZE: "Bronce", SILVER: "Plata", GOLD: "Oro", PLATINUM: "Platino", EMERALD: "Esmeralda", DIAMOND: "Diamante", MASTER: "Master", GRANDMASTER: "Gran Maestro", CHALLENGER: "Challenger" };

export default async function BuscarDuoPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const parties = await prisma.party.findMany({
    where: { game: "LEAGUE_OF_LEGENDS", status: "OPEN", maxPlayers: { lte: 2 } },
    orderBy: { createdAt: "desc" },
    take: 6,
    select: { id: true, name: true, lolRankMin: true, lolRankMax: true, maxPlayers: true, _count: { select: { members: true } } },
  }).catch(() => []);

  return (
    <div className="home min-h-screen flex flex-col">
      <JsonLd data={faqJsonLd(GUIDE.faq)} />
      <PublicHeader />
      <main className="flex-1 home-section guide-wrap">
        <GameHero
          img="/games/lol.jpg"
          alt="League of Legends"
          title="Buscar duo en LoL para ranked"
          crumbs={[{ name: "League of Legends", path: "/league-of-legends" }, { name: "Buscar duo", path: "/league-of-legends/buscar-duo" }]}
        />
        <p className="home-lead">Encuentra pareja para solo/duo, flex o normales en EUW, filtrando por rango y rol. Gratis y en español.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/parties/new" className="home-btn">Publicar que busco duo</Link>
          <Link href="/league-of-legends" className="home-btn home-btn--ghost">Ver todo LoL</Link>
        </div>

        {parties.length > 0 && (
          <section className="mt-6">
            <h2 className="home-h3">Buscando duo ahora mismo</h2>
            <ul className="guide-index">
              {parties.map((p) => (
                <li key={p.id}>
                  <Link href={`/parties/${p.id}`} className="home-game guide-card">
                    <div className="home-game-body">
                      <span className="text-white font-medium">{p.name}</span>
                      <span className="home-p text-sm">
                        {p._count.members}/{p.maxPlayers} jugadores
                        {p.lolRankMin && p.lolRankMax && ` · ${RANK[p.lolRankMin]} → ${RANK[p.lolRankMax]}`}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <GuideBody guide={GUIDE} />
        <GuideFaq faq={GUIDE.faq} />
        <p className="guide-more">Sigue leyendo: <Link href="/guias/como-encontrar-gente-para-jugar-online" className="home-inline-link">cómo encontrar gente para jugar online sin tóxicos</Link></p>
      </main>
      <Footer />
    </div>
  );
}
