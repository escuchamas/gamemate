"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, X, BookOpen, Server, Sparkles } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { GameIcon } from "@/components/game-icon";

// Menú de las páginas públicas: «Juegos» desplegable + Ver juntos + Guías en
// escritorio; en móvil, un botón que abre el menú completo.
const GAMES = [
  { game: "MINECRAFT", href: "/minecraft", label: "Minecraft", sub: "Survival, SMP y modpacks" },
  { game: "LEAGUE_OF_LEGENDS", href: "/league-of-legends", label: "League of Legends", sub: "Duo, flex, Clash y ARAM" },
  { game: "PROJECT_ZOMBOID", href: "/project-zomboid", label: "Project Zomboid", sub: "Cooperativo y roleplay" },
  { game: "POKEMON", href: "/pokemon", label: "Pokémon", sub: "Dualocke y Soul Link" },
] as const;

export function PublicNav({ guidesLabel, loginLabel, signupLabel }: { guidesLabel: string; loginLabel: string; signupLabel: string }) {
  const [games, setGames] = useState(false);
  const [mobile, setMobile] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  // Cerrar al cambiar de página, al pulsar fuera o con Escape
  useEffect(() => { setGames(false); setMobile(false); }, [pathname]);
  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setGames(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setGames(false); setMobile(false); } };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, []);

  return (
    <>
      {/* Escritorio */}
      <nav aria-label="Principal" className="pnav">
        <div className="pnav-drop" ref={ref}>
          <button type="button" className="home-link pnav-trigger" aria-expanded={games} aria-controls="pnav-games" onClick={() => setGames((v) => !v)}>
            Juegos <ChevronDown className={`w-4 h-4 transition-transform ${games ? "rotate-180" : ""}`} aria-hidden />
          </button>
          {games && (
            <div id="pnav-games" className="pnav-panel">
              {GAMES.map((g) => (
                <Link key={g.href} href={g.href} className="pnav-item">
                  <GameIcon game={g.game} size="md" />
                  <span><span className="pnav-item-title">{g.label}</span><span className="pnav-item-sub">{g.sub}</span></span>
                </Link>
              ))}
              <Link href="/servers" className="pnav-item pnav-item--small">
                <Server className="w-4 h-4 text-[var(--accent)]" aria-hidden /> Servidores en español
              </Link>
            </div>
          )}
        </div>
        <Link href="/ver-series-y-anime" className="home-link">Ver series y anime</Link>
        <Link href="/juegos-fanmade" className="home-link">Juegos fanmade</Link>
        <Link href="/guias" className="home-link">{guidesLabel}</Link>
      </nav>

      {/* Móvil */}
      <button type="button" className="pnav-burger" aria-label={mobile ? "Cerrar menú" : "Abrir menú"} aria-expanded={mobile} onClick={() => setMobile((v) => !v)}>
        {mobile ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>
      {mobile && (
        <div className="pnav-sheet">
          <p className="pnav-sheet-label">Juegos</p>
          {GAMES.map((g) => (
            <Link key={g.href} href={g.href} className="pnav-item">
              <GameIcon game={g.game} size="md" />
              <span><span className="pnav-item-title">{g.label}</span><span className="pnav-item-sub">{g.sub}</span></span>
            </Link>
          ))}
          <p className="pnav-sheet-label">Más</p>
          <Link href="/ver-series-y-anime" className="pnav-item"><GameIcon game="WATCH" size="md" /><span className="pnav-item-title">Ver series y anime</span></Link>
          <Link href="/juegos-fanmade" className="pnav-item pnav-item--small"><Sparkles className="w-4 h-4 text-[var(--accent)]" aria-hidden /> Juegos fanmade e indie</Link>
          <Link href="/guias" className="pnav-item pnav-item--small"><BookOpen className="w-4 h-4 text-[var(--accent)]" aria-hidden /> {guidesLabel}</Link>
          <Link href="/servers" className="pnav-item pnav-item--small"><Server className="w-4 h-4 text-[var(--accent)]" aria-hidden /> Servidores en español</Link>
          <div className="pnav-sheet-actions">
            <Link href="/login" className="home-btn home-btn--ghost">{loginLabel}</Link>
            <Link href="/register" className="home-btn">{signupLabel}</Link>
          </div>
        </div>
      )}
    </>
  );
}
