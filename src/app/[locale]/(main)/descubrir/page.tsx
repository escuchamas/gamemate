import { officialCover } from "@/lib/catalog";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";
import { GAME_LABELS, SKILL_LABELS } from "@/lib/constants";
import { SwipeDeck, type DeckParty } from "./swipe-deck";
import { isOfficialHost } from "@/lib/admin";
import { isValidSchedule, relativeSession, WEEKDAYS } from "@/lib/schedule";

export const metadata: Metadata = { title: "Descubrir parties", robots: NOINDEX };

const COVERS: Record<string, string> = {
  MINECRAFT: "/games/biome-minecraft.webp",
  LEAGUE_OF_LEGENDS: "/games/lol.jpg",
  PROJECT_ZOMBOID: "/games/PZ.jpg",
  POKEMON: "/games/pokemon.jpg",
  WATCH: "/games/ver-juntos.jpg",
};
const SKILL_ORDER = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"];
const DEMO_DOMAIN = "@gamemate-demo.fake";

// «Tinder de parties»: parties abiertas a las que aún no perteneces, ordenadas por afinidad.
export default async function DescubrirPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const me = session.user.id;

  const [myGames, parties] = await Promise.all([
    prisma.gameProfile.findMany({ where: { userId: me }, select: { game: true, skillLevel: true } }),
    prisma.party.findMany({
      where: {
        status: "OPEN",
        creatorId: { not: me },
        creator: { NOT: { email: { endsWith: DEMO_DOMAIN } } },
        members: { none: { userId: me } },
        joinRequests: { none: { userId: me, status: "PENDING" } },
      },
      orderBy: { createdAt: "desc" },
      take: 60,
      select: {
        id: true, name: true, description: true, game: true, gameLabel: true, pokemonGame: true,
        skillLevel: true, maxPlayers: true, createdAt: true, weeklyDay: true, weeklyTime: true,
        creator: { select: { email: true } },
        media: { select: { title: true, posterUrl: true } },
        members: {
          orderBy: { joinedAt: "asc" }, take: 6,
          select: { user: { select: { id: true, name: true, image: true, gamerProfile: { select: { voicePref: true, goal: true } } } } },
        },
        _count: { select: { members: true } },
      },
    }),
  ]);

  const skillOf = new Map(myGames.map((g) => [g.game as string, SKILL_ORDER.indexOf(g.skillLevel)]));
  const now = Date.now();
  const deck: DeckParty[] = parties
    .filter((p) => p._count.members < p.maxPlayers)
    .map((p) => {
      const reasons: string[] = [];
      let score = 0;
      const weekly = isValidSchedule(p.weeklyDay, p.weeklyTime);
      const official = weekly && isOfficialHost(p.creator.email);
      if (official) { score += 1000; reasons.push("Evento oficial"); }
      if (weekly) { score += 30; reasons.push(`Cada ${WEEKDAYS[p.weeklyDay!].toLowerCase()} ${p.weeklyTime} · ${relativeSession(p.weeklyDay!, p.weeklyTime!)}`); }
      if (skillOf.has(p.game)) {
        score += 100; reasons.push(`Juegas a ${GAME_LABELS[p.game]}`);
        const d = Math.abs((skillOf.get(p.game) ?? 0) - SKILL_ORDER.indexOf(p.skillLevel));
        if (d === 0) { score += 40; reasons.push("Tu mismo nivel"); } else if (d === 1) score += 15;
      }
      if (p.maxPlayers - p._count.members === 1) { score += 20; reasons.push("Solo falta 1"); }
      score += Math.max(0, 30 - (now - p.createdAt.getTime()) / 36e5 / 4); // más reciente, más arriba
      return {
        id: p.id,
        name: p.name,
        description: p.description,
        gameName: p.game === "OTHER" ? p.gameLabel ?? "Otro juego" : p.game === "WATCH" ? p.media?.title ?? "Ver juntos" : p.game === "POKEMON" && p.pokemonGame ? `Pokémon ${p.pokemonGame}` : GAME_LABELS[p.game],
        game: p.game,
        cover: p.media?.posterUrl ?? officialCover(p.game, "cover_big_2x") ?? COVERS[p.game] ?? null,
        skill: SKILL_LABELS[p.skillLevel],
        members: p.members.map((m) => ({ id: m.user.id, name: m.user.name, image: m.user.image, voicePref: m.user.gamerProfile?.voicePref ?? null, goal: m.user.gamerProfile?.goal ?? null })),
        memberCount: p._count.members,
        maxPlayers: p.maxPlayers,
        reasons,
        score,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 30);

  return (
    <div className="max-w-md mx-auto flex flex-col gap-4">
      <header>
        <h1 className="text-xl font-bold text-white">Descubrir parties</h1>
        <p className="text-sm text-[var(--muted-foreground)]">Desliza a la derecha para pedir unirte, a la izquierda para pasar.</p>
      </header>
      <SwipeDeck parties={deck} />
    </div>
  );
}
