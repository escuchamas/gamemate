import { Gamepad2 } from "lucide-react";

// Icono de juego: miniatura de la ilustración del juego (en lugar de un emoji).
// Sin hooks: sirve en componentes de servidor y de cliente.
const ART: Record<string, string> = {
  MINECRAFT: "/games/biome-minecraft.webp",
  LEAGUE_OF_LEGENDS: "/games/lol.jpg",
  PROJECT_ZOMBOID: "/games/PZ.jpg",
  POKEMON: "/games/pokemon.jpg",
  WATCH: "/games/ver-juntos.jpg",
};

const SIZES = { sm: "w-7 h-7 rounded-md", md: "w-10 h-10 rounded-lg", lg: "w-14 h-14 rounded-xl" } as const;

export function GameIcon({ game, size = "md", className = "" }: { game: string; size?: keyof typeof SIZES; className?: string }) {
  const box = `${SIZES[size]} flex-shrink-0 overflow-hidden border border-[var(--card-border)] ${className}`;
  const src = ART[game];
  if (!src) {
    return (
      <span className={`${box} flex items-center justify-center bg-[var(--muted)] text-[var(--accent)]`} aria-hidden>
        <Gamepad2 className="w-1/2 h-1/2" strokeWidth={2} />
      </span>
    );
  }
  return <img src={src} alt="" aria-hidden className={`${box} object-cover`} />;
}
