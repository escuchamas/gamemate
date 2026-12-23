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
import { POKEMON_MODE_LABELS } from "@/lib/constants";
import type { Guide } from "@/lib/guias";

// Página de Pokémon: retos en pareja o grupo (Dualocke, Soul Link, Nuzlocke cooperativo).
export const metadata: Metadata = {
  alternates: localeAlternates("es", "/pokemon", { esOnly: true }),
  title: "Dualocke y Soul Link: busca compañero para tu reto",
  description:
    "Busca compañero para hacer un Dualocke, un Soul Link o un Nuzlocke en grupo de Pokémon. Reglas explicadas, juegos y romhacks, y parties en español.",
};

export const revalidate = 300;

const GUIDE: Guide = {
  slug: "pokemon", title: "", h1: "", description: "", updated: "2026-12-23", readMinutes: 5,
  body: [
    { type: "p", text: "Un Nuzlocke ya es un reto: solo capturas el primer Pokémon de cada ruta y, si uno se debilita, lo das por muerto. Hacerlo con otra persona lo cambia todo: hay alguien con quien celebrar cada medalla, con quien llorar cada muerte y a quien echarle la culpa cuando su crítico mata a tu inicial." },
    { type: "h2", text: "Dualocke, Soul Link y Nuzlocke cooperativo: diferencias" },
    { type: "list", items: [
      "Dualocke: cada uno juega su propia partida (el mismo juego u otro) con las mismas reglas, y vais comparando el progreso. Es la forma más sencilla de empezar.",
      "Soul Link: las capturas van por parejas. Lo que captura uno en una ruta queda vinculado a lo que captura el otro en la misma ruta, y si uno de los dos muere, muere también su pareja. Lo habitual es que tampoco podáis repetir tipo principal en el equipo.",
      "Nuzlocke cooperativo: una sola partida, varias personas decidiendo juntas (quién entra en el equipo, qué riesgo se toma en cada combate). Muy buena opción para jugar en directo o por llamada.",
      "Carrera: mismas reglas, cada uno su partida, y gana quien llegue antes a la Liga con vida.",
    ] },
    { type: "h2", text: "Reglas básicas que conviene acordar" },
    { type: "steps", items: [
      "Primera captura por ruta y mote obligatorio (los motes hacen que duela más perderlos, que es la gracia).",
      "Pokémon debilitado = muerto. Se manda a una caja de «cementerio» y no se vuelve a usar.",
      "Cláusula de duplicados y de shinies: decidid antes si se puede repetir encuentro cuando sale una especie que ya tenéis.",
      "Tope de nivel: no pasar del nivel del Pokémon más fuerte del próximo líder, para que nadie gane a fuerza de entrenar.",
      "Objetos en combate: libres, limitados o prohibidos. En Soul Link es mejor que los dos tengáis la misma regla.",
      "Qué pasa si se pierde el equipo entero: game over, o se permite seguir con lo que quede en el PC.",
    ] },
    { type: "h2", text: "Qué juego elegir" },
    { type: "p", text: "Para un primer Dualocke van muy bien los juegos con rutas variadas y dificultad razonable, como Rojo Fuego/Verde Hoja, Esmeralda, Platino u Oro HeartGold/Plata SoulSilver. Si ya tenéis experiencia, los romhacks de dificultad (Radical Red, Renegade Platinum, Emerald Kaizo) son el siguiente paso. En un Soul Link, lo más cómodo es que los dos juguéis el mismo juego para que las rutas coincidan." },
    { type: "h2", text: "Cómo encontrar compañero" },
    { type: "p", text: "En GameMate creas una party de Pokémon, eliges la modalidad y el juego, y marcas las reglas desde el principio. Quien se une ya sabe a qué viene. En el chat de la party podéis apuntar capturas y muertes, y el progreso se marca por medallas para que se vea en qué punto vais." },
  ],
  faq: [
    { q: "¿Qué es un Dualocke?", a: "Un Nuzlocke para dos personas: cada una juega su propia partida de Pokémon con las mismas reglas (primera captura por ruta, Pokémon debilitado = muerto) y vais comparando el progreso." },
    { q: "¿En qué se diferencia el Soul Link del Dualocke?", a: "En el Soul Link las capturas van vinculadas por parejas: lo que captura cada uno en la misma ruta queda unido y, si uno muere, el otro también. En un Dualocke cada partida es independiente." },
    { q: "¿Dónde encuentro gente para hacer un Soul Link?", a: "En GameMate puedes crear una party de Pokémon en modo Soul Link, indicar el juego y las reglas, y esperar a que se una alguien de tu nivel, o unirte a una que ya esté abierta." },
  ],
};

export default async function PokemonPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const parties = await prisma.party.findMany({
    where: { game: "POKEMON", status: "OPEN" },
    orderBy: { createdAt: "desc" },
    take: 6,
    select: { id: true, name: true, pokemonGame: true, pokemonMode: true, maxPlayers: true, _count: { select: { members: true } } },
  }).catch(() => []);

  return (
    <div className="home min-h-screen flex flex-col">
      <JsonLd data={faqJsonLd(GUIDE.faq)} />
      <PublicHeader />
      <main className="flex-1 home-section guide-wrap">
        <GameHero
          img="/games/pokemon.jpg"
          alt="Dos eslabones unidos sobre hierba alta: retos de Pokémon en pareja"
          title="Busca compañero para tu Dualocke o Soul Link"
          crumbs={[{ name: "Pokémon", path: "/pokemon" }]}
        />
        <p className="home-lead">Crea una party de Pokémon, elige modalidad, juego y reglas, y encuentra a alguien de tu nivel para sufrir juntos cada combate contra un líder.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/parties/new" className="home-btn">Crear party de Pokémon</Link>
          <Link href="/parties?game=POKEMON" className="home-btn home-btn--ghost">Ver parties abiertas</Link>
        </div>

        {parties.length > 0 && (
          <section className="mt-6">
            <h2 className="home-h3">Buscando compañero ahora mismo</h2>
            <ul className="guide-index">
              {parties.map((p) => (
                <li key={p.id}>
                  <Link href={`/parties/${p.id}`} className="home-game guide-card">
                    <div className="home-game-body">
                      <span className="text-white font-medium">{p.name}</span>
                      <span className="home-p text-sm">
                        {p.pokemonMode ? POKEMON_MODE_LABELS[p.pokemonMode]?.split(" (")[0] : "Pokémon"}
                        {p.pokemonGame && ` · ${p.pokemonGame}`} · {p._count.members}/{p.maxPlayers} jugadores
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
        <p className="guide-more">
          GameMate es una comunidad de jugadores independiente, sin relación con Nintendo, Game Freak ni The Pokémon Company.
          Pokémon es una marca de sus respectivos propietarios.
        </p>
      </main>
      <Footer />
    </div>
  );
}
