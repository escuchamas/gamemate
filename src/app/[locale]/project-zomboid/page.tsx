import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/navigation";
import { Footer } from "@/components/layout/footer";
import { PublicHeader } from "@/components/layout/public-header";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { JsonLd, faqJsonLd } from "@/components/json-ld";
import { GameGuide, GUIDES } from "@/components/game-guide";
import { localeAlternates } from "@/lib/seo";
import { GameHero } from "@/components/game-hero";
import { FeatureIcon } from "@/components/ui/feature-icon";
import { Skull, Lock, Server } from "lucide-react";

export const metadata: Metadata = {
  alternates: localeAlternates("es", "/project-zomboid", { esOnly: true }),
  title: "Buscar compañeros de Project Zomboid en español",
  description:
    "Encuentra supervivientes para Project Zomboid: roleplay, hardcore, PvE, PvP. Servidores y parties en español. Perfiles verificados. Gratis.",
  openGraph: {
    title: "Buscar compañeros de Project Zomboid en español | GameMate",
    description: "Encuentra supervivientes para PZ: roleplay, hardcore, PvE, PvP. Servidores y parties en español verificados.",
    url: "https://gamemate.es/es/project-zomboid",
    siteName: "GameMate",
    type: "website",
  },
};

const FAQ = [
  {
    q: "¿Cómo encuentro gente para jugar Project Zomboid en español?",
    a: "En GameMate puedes unirte a parties de PZ filtradas por estilo: roleplay, hardcore, survival relajado, PvE o PvP. También hay servidores permanentes en español.",
  },
  {
    q: "¿Hay servidores de Project Zomboid en español?",
    a: "Sí. En el tablón de GameMate encontrarás servidores hispanos como MEMENTO MORI, NosferaDomain o BlackOut En La Mazmorra, con diferentes configuraciones.",
  },
  {
    q: "¿Qué configuraciones de servidor hay disponibles?",
    a: "Vanilla, mods de calidad de vida, roleplay obligatorio, permadeath, PvEvP, supervivencia extrema. Filtra por estilo para encontrar lo que buscas.",
  },
  {
    q: "¿Hace falta experiencia previa?",
    a: "No. Hay parties para todos los niveles, desde principiantes que quieren aprender hasta veteranos buscando configuraciones extremas.",
  },
];

// Generada por adelantado y renovada cada 5 minutos con las parties nuevas
export const revalidate = 300;

export default async function ProjectZomboidPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale); // permite generar la página por adelantado
  const parties = await prisma.party.findMany({
    where: { game: "PROJECT_ZOMBOID", status: { in: ["OPEN", "FULL"] } },
    orderBy: { createdAt: "desc" },
    take: 6,
    select: {
      id: true, name: true, skillLevel: true, status: true,
      maxPlayers: true, modded: true,
      _count: { select: { members: true } },
    },
  });

  const SKILL: Record<string, string> = { BEGINNER: "Principiante", INTERMEDIATE: "Intermedio", ADVANCED: "Avanzado", EXPERT: "Experto" };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--background)]">
      <PublicHeader />

      <main className="flex-1 max-w-4xl mx-auto w-full px-6 py-12 flex flex-col gap-12">

        {/* Hero */}
        <div className="flex flex-col gap-4">
          <GameHero img="/games/PZ.jpg" alt="Project Zomboid" title="Buscar gente para jugar Project Zomboid" crumbs={[{ name: "Project Zomboid", path: "/project-zomboid" }]} />
          <p className="text-lg text-[var(--muted-foreground)] max-w-2xl">
            Encuentra supervivientes para tu run de PZ — roleplay, hardcore, vanilla o mods. Parties y servidores permanentes en español con comunidad verificada.
          </p>
          <div className="flex gap-3 flex-wrap">
            <Link href="/register" className="px-6 py-3 rounded-xl bg-[var(--primary)] text-white shadow-[0_3px_0_var(--primary-edge)] active:translate-y-[3px] active:shadow-none font-semibold hover:bg-[var(--primary-hover)] transition-colors">
              Buscar supervivientes gratis
            </Link>
            <Link href="/parties?game=PROJECT_ZOMBOID" className="px-6 py-3 rounded-xl bg-[var(--card)] border border-[var(--card-border)] text-white font-semibold hover:bg-[var(--muted)] transition-colors">
              Ver parties activas
            </Link>
          </div>
          <p className="text-sm text-[var(--muted-foreground)]">¿Primera vez en multijugador? <Link href="/guias/como-jugar-project-zomboid-con-amigos" className="text-orange-400 underline underline-offset-2">Cómo jugar Project Zomboid con amigos</Link></p>
        </div>

        {/* Parties */}
        {parties.length > 0 && (
          <section>
            <h2 className="text-xl font-bold text-white mb-4">Parties de Project Zomboid ahora mismo</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {parties.map((p) => (
                <Link key={p.id} href={`/parties/${p.id}`}
                  className="rounded-xl bg-[var(--card)] border border-[var(--card-border)] p-4 hover:border-orange-500/50 transition-all flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm text-white truncate">{p.name}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${p.status === "OPEN" ? "bg-green-500/20 text-green-400" : "bg-amber-500/20 text-amber-400"}`}>
                      {p.status === "OPEN" ? "Abierta" : "Llena"}
                    </span>
                  </div>
                  <div className="flex gap-2 text-xs text-[var(--muted-foreground)]">
                    <span>{SKILL[p.skillLevel]}</span>
                    <span>·</span>
                    <span>{p._count.members}/{p.maxPlayers} jugadores</span>
                    {p.modded && <><span>·</span><span className="text-purple-400">Mods</span></>}
                  </div>
                </Link>
              ))}
            </div>
            <div className="text-center mt-4">
              <Link href="/parties?game=PROJECT_ZOMBOID" className="text-sm text-orange-400 hover:text-orange-300 transition-colors">
                Ver todas las parties de Project Zomboid →
              </Link>
            </div>
          </section>
        )}

        {/* Por qué */}
        <section>
          <h2 className="text-xl font-bold text-white mb-4">¿Por qué usar GameMate para PZ?</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { icon: Skull, tone: "orange" as const, title: "Todos los estilos", desc: "Roleplay, hardcore, vanilla, mods, PvE, PvP. Encuentra exactamente el tipo de run que buscas." },
              { icon: Lock, tone: "mint" as const, title: "Comunidad fiable", desc: "Sin gente que abandona al segundo día. Las valoraciones penalizan la falta de compromiso." },
              { icon: Server, tone: "orange" as const, title: "Servidores reales", desc: "Además de parties, encuentra servidores permanentes hispanohablantes verificados." },
            ].map((item) => (
              <div key={item.title} className="rounded-xl bg-[var(--card)] border border-[var(--card-border)] p-5">
                <div className="mb-3"><FeatureIcon icon={item.icon} tone={item.tone} /></div>
                <h3 className="font-semibold text-white text-sm mb-1">{item.title}</h3>
                <p className="text-xs text-[var(--muted-foreground)]">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Servidores */}
        <section>
          <h2 className="text-xl font-bold text-white mb-2">Servidores de Project Zomboid en español</h2>
          <p className="text-sm text-[var(--muted-foreground)] mb-4">
            ¿Prefieres un servidor permanente? Consulta el tablón de GameMate con servidores hispanos como MEMENTO MORI, NosferaDomain o BlackOut En La Mazmorra.
          </p>
          <Link href="/servers?game=PROJECT_ZOMBOID" className="inline-flex px-5 py-2.5 rounded-xl bg-[var(--card)] border border-[var(--card-border)] text-white hover:border-orange-500/50 transition-all text-sm font-medium">
            Ver servidores de Project Zomboid →
          </Link>
        </section>

        <GameGuide {...GUIDES.pz} />

        <JsonLd data={faqJsonLd(FAQ)} />
        {/* FAQ */}
        <section>
          <h2 className="text-xl font-bold text-white mb-4">Preguntas frecuentes</h2>
          <div className="flex flex-col gap-4">
            {FAQ.map((item) => (
              <div key={item.q} className="rounded-xl bg-[var(--card)] border border-[var(--card-border)] p-5">
                <h3 className="font-semibold text-white text-sm mb-1">{item.q}</h3>
                <p className="text-sm text-[var(--muted-foreground)]">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="text-center rounded-2xl bg-orange-600/10 border border-orange-500/20 p-8">
          <h2 className="text-2xl font-bold text-white mb-2">¿Listo para sobrevivir juntos?</h2>
          <p className="text-[var(--muted-foreground)] mb-6">Regístrate gratis y encuentra tu equipo de supervivencia en minutos.</p>
          <Link href="/register" className="px-8 py-3 rounded-xl bg-[var(--primary)] text-white shadow-[0_3px_0_var(--primary-edge)] active:translate-y-[3px] active:shadow-none font-semibold hover:bg-[var(--primary-hover)] transition-colors text-lg">
            Empezar gratis
          </Link>
        </section>

      </main>
      <Footer />
    </div>
  );
}
