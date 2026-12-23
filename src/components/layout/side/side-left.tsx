import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { SideNav, type SideGame } from "./side-nav";

const GAMES = ["MINECRAFT", "PROJECT_ZOMBOID", "LEAGUE_OF_LEGENDS", "POKEMON", "WATCH", "OTHER"] as const;
const DEMO_DOMAIN = "@gamemate-demo.fake";

export async function SideLeft() {
  const tg = await getTranslations("games");
  const rows = await prisma.party.groupBy({
    by: ["game"],
    where: { status: "OPEN", creator: { email: { not: { endsWith: DEMO_DOMAIN } } } },
    _count: { _all: true },
  });
  const open = new Map(rows.map((r) => [r.game as string, r._count._all]));
  const games: SideGame[] = GAMES.map((g) => ({ value: g, label: tg(g), open: open.get(g) ?? 0 }));
  const totalOpen = games.reduce((n, g) => n + g.open, 0);
  return (
    <Suspense fallback={null}>
      <SideNav games={games} totalOpen={totalOpen} />
    </Suspense>
  );
}
