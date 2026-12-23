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
import { Star, Target, ClipboardList } from "lucide-react";

export const metadata: Metadata = {
  alternates: localeAlternates("es", "/minecraft", { esOnly: true }),
  title: "Buscar compañeros de Minecraft en español",
  description:
    "Encuentra jugadores de Minecraft a tu nivel: survival, hardcore, SMP, modpacks. Comunidad española activa. Perfiles verificados y sistema de reputación. Gratis.",
  openGraph: {
    title: "Buscar compañeros de Minecraft en español | GameMate",
    description: "Encuentra jugadores de Minecraft a tu nivel. Survival, hardcore, SMP, modpacks. Comunidad española verificada.",
    url: "https://gamemate.es/es/minecraft",
    siteName: "GameMate",
    type: "website",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "Buscar compañeros de Minecraft en español",
  description: "Plataforma para encontrar jugadores de Minecraft en español a tu nivel.",
  url: "https://gamemate.es/es/minecraft",
  inLanguage: "es",
};

const FAQ = [
  {
    q: "¿Cómo encuentro compañeros para Minecraft en español?",
    a: "En GameMate puedes crear o unirte a parties de Minecraft filtradas por nivel, versión (Java/Bedrock) y estilo de juego. Todos los perfiles están verificados.",
  },
  {
    q: "¿Para qué modos de juego hay parties?",
    a: "Survival vanilla, hardcore, SkyBlock, SMP, modpacks como RLCraft o ATM9, creativo, factions y más. Filtra por nivel para encontrar gente a tu altura.",
  },
  {
    q: "¿Es gratuito?",
    a: "Completamente gratis para los jugadores. Sin suscripciones ni anuncios. GameMate vive de donaciones voluntarias.",
  },
  {
    q: "¿También hay servidores de Minecraft en español?",
    a: "Sí, en el tablón de servidores de GameMate puedes encontrar servidores permanentes en español como Supercraft, Obsilion, DEATHZONE o Arefy.",
  },
];

// Generada por adelantado y renovada cada 5 minutos con las parties nuevas
export const revalidate = 300;

export default async function MinecraftPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale); // permite generar la página por adelantado
  const parties = await prisma.party.findMany({
    where: { game: "MINECRAFT", status: { in: ["OPEN", "FULL"] } },
    orderBy: { createdAt: "desc" },
    take: 6,
    select: {
      id: true, name: true, skillLevel: true, status: true,
      maxPlayers: true, minecraftVersion: true, modded: true,
      _count: { select: { members: true } },
    },
  });

  const SKILL: Record<string, string> = { BEGINNER: "Principiante", INTERMEDIATE: "Intermedio", ADVANCED: "Avanzado", EXPERT: "Experto" };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--background)]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <PublicHeader />

      <main className="flex-1 max-w-4xl mx-auto w-full px-6 py-12 flex flex-col gap-12">

        {/* Hero */}
        <div className="flex flex-col gap-4">
          <GameHero img="/games/biome-minecraft.webp" alt="Minecraft" title="Buscar gente para jugar Minecraft en español" crumbs={[{ name: "Minecraft", path: "/minecraft" }]} />
          <p className="text-lg text-[var(--muted-foreground)] max-w-2xl">
            Encuentra jugadores de Minecraft a tu nivel — survival, hardcore, SMP, modpacks. Todos los perfiles verificados, con reputación real de la comunidad.
          </p>
          <div className="flex gap-3 flex-wrap">
            <Link href="/register" className="px-6 py-3 rounded-xl bg-[var(--primary)] text-white shadow-[0_3px_0_var(--primary-edge)] active:translate-y-[3px] active:shadow-none font-semibold hover:bg-[var(--primary-hover)] transition-colors">
              Buscar equipo gratis
            </Link>
            <Link href="/parties?game=MINECRAFT" className="px-6 py-3 rounded-xl bg-[var(--card)] border border-[var(--card-border)] text-white font-semibold hover:bg-[var(--muted)] transition-colors">
              Ver parties activas
            </Link>
          </div>
          <p className="text-sm text-[var(--muted-foreground)]">¿Aún no sabéis cómo montar la partida? <Link href="/guias/como-crear-servidor-minecraft-para-jugar-con-amigos" className="text-orange-400 underline underline-offset-2">Cómo jugar Minecraft con amigos: Realms, LAN o servidor</Link></p>
        </div>

        {/* Parties activas */}
        {parties.length > 0 && (
          <section>
            <h2 className="text-xl font-bold text-white mb-4">Parties de Minecraft ahora mismo</h2>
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
                    {p.minecraftVersion && <><span>·</span><span>{p.minecraftVersion}</span></>}
                  </div>
                </Link>
              ))}
            </div>
            <div className="text-center mt-4">
              <Link href="/parties?game=MINECRAFT" className="text-sm text-orange-400 hover:text-orange-300 transition-colors">
                Ver todas las parties de Minecraft →
              </Link>
            </div>
          </section>
        )}

        {/* Por qué GameMate */}
        <section>
          <h2 className="text-xl font-bold text-white mb-4">¿Por qué usar GameMate para Minecraft?</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { icon: Star, tone: "orange" as const, title: "Reputación verificada", desc: "Cada jugador tiene valoraciones reales de partidas anteriores. Sin sorpresas." },
              { icon: Target, tone: "mint" as const, title: "Filtro por nivel", desc: "Principiante, intermedio, avanzado o experto. Encuentras gente a tu altura." },
              { icon: ClipboardList, tone: "orange" as const, title: "Normas claras", desc: "Cada party tiene reglas definidas: vanilla, mods, horarios, estilo de juego." },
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
          <h2 className="text-xl font-bold text-white mb-2">Servidores de Minecraft en español</h2>
          <p className="text-sm text-[var(--muted-foreground)] mb-4">
            ¿Buscas un servidor permanente? En el tablón de GameMate encontrarás servidores como Supercraft, Obsilion, DEATHZONE o Arefy.
          </p>
          <Link href="/servers?game=MINECRAFT" className="inline-flex px-5 py-2.5 rounded-xl bg-[var(--card)] border border-[var(--card-border)] text-white hover:border-orange-500/50 transition-all text-sm font-medium">
            Ver servidores de Minecraft →
          </Link>
        </section>

        <GameGuide {...GUIDES.minecraft} />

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

        {/* CTA final */}
        <section className="text-center rounded-2xl bg-orange-600/10 border border-orange-500/20 p-8">
          <h2 className="text-2xl font-bold text-white mb-2">¿Listo para encontrar tu equipo?</h2>
          <p className="text-[var(--muted-foreground)] mb-6">Regístrate gratis y crea o únete a una party de Minecraft en menos de 2 minutos.</p>
          <Link href="/register" className="px-8 py-3 rounded-xl bg-[var(--primary)] text-white shadow-[0_3px_0_var(--primary-edge)] active:translate-y-[3px] active:shadow-none font-semibold hover:bg-[var(--primary-hover)] transition-colors text-lg">
            Empezar gratis
          </Link>
        </section>

      </main>
      <Footer />
    </div>
  );
}
