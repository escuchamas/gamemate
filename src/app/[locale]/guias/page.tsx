import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PublicHeader } from "@/components/layout/public-header";
import { Footer } from "@/components/layout/footer";
import { localeAlternates } from "@/lib/seo";
import { GUIAS } from "@/lib/guias";

export const metadata: Metadata = {
  alternates: localeAlternates("es", "/guias", { esOnly: true }),
  title: "Guías para jugar online con amigos",
  description:
    "Guías en español para encontrar gente con la que jugar, buscar duo en LoL y montar partidas de Minecraft y Project Zomboid con amigos.",
};

export default async function GuiasPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const all = [
    { href: "/league-of-legends/buscar-duo", title: "Buscar duo en LoL: cómo encontrar pareja para ranked", description: "Roles que encajan, cómo elegir duo por rango y qué mirar antes de la primera partida." },
    ...GUIAS.map((g) => ({ href: `/guias/${g.slug}`, title: g.h1, description: g.description })),
  ];
  return (
    <div className="home min-h-screen flex flex-col">
      <PublicHeader />
      <main className="flex-1 home-section guide-wrap">
        <h1 className="home-h1 game-h1">Guías para jugar con amigos</h1>
        <p className="home-lead">Lo que nos habría gustado saber antes de buscar grupo: dónde encontrar gente, cómo montar la partida y qué acordar para que el grupo dure.</p>
        <ul className="guide-index">
          {all.map((g) => (
            <li key={g.href}>
              <Link href={g.href} className="home-game guide-card">
                <div className="home-game-body">
                  <h2 className="home-h3">{g.title}</h2>
                  <p className="home-p">{g.description}</p>
                  <span className="home-game-cta">Leer guía</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </div>
  );
}
