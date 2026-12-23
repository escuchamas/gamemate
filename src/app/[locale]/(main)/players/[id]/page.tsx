import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";
import { Link } from "@/i18n/navigation";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { PlayStyleChips } from "@/components/profile/play-style-chips";
import { igdbCover } from "@/lib/catalog";
import { BADGE_INFO, GAME_LABELS } from "@/lib/constants";
import { GameIcon } from "@/components/game-icon";
import { AddFriendForm } from "../../friends/add-friend-form";
import { MessageCircle, Star, Users } from "lucide-react";
import { getXpFor } from "@/lib/xp";
import { LevelRing } from "@/components/profile/level-ring";
import { LevelCard } from "@/components/profile/level-card";

// Perfil de otro jugador: solo con sesión y fuera de Google (datos de personas).
export const metadata: Metadata = { title: "Perfil de jugador", robots: NOINDEX };

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session) redirect("/login");
  if (id === session.user.id) redirect("/profile");
  if (!/^[a-z0-9]{10,40}$/i.test(id)) notFound();

  const [player, friendship, partiesTogether] = await Promise.all([
    prisma.user.findUnique({
      where: { id },
      select: {
        id: true, name: true, username: true, image: true, bio: true, banned: true,
        reputation: true, reputationCount: true, createdAt: true,
        gamerProfile: { select: { voicePref: true, goal: true, overallLevel: true } },
        userGames: { orderBy: { createdAt: "asc" }, select: { game: { select: { id: true, name: true, coverImageId: true } } } },
        gameProfiles: { select: { game: true, skillLevel: true } },
        badges: { select: { badge: true } },
        _count: { select: { partyMembers: true } },
      },
    }),
    prisma.friendship.findFirst({
      where: { OR: [{ senderId: session.user.id, receiverId: id }, { senderId: id, receiverId: session.user.id }] },
      select: { status: true, senderId: true },
    }),
    prisma.party.count({
      where: { AND: [{ members: { some: { userId: id } } }, { members: { some: { userId: session.user.id } } }] },
    }),
  ]);
  if (!player || player.banned) notFound();
  const xp = await getXpFor(player.id);

  const since = player.createdAt.toLocaleDateString("es-ES", { month: "long", year: "numeric" });
  const gp = player.gamerProfile;

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-5">
      <section className="rounded-xl bg-[var(--card)] border border-[var(--card-border)] overflow-hidden">
        <div className="h-20 bg-gradient-to-r from-orange-600/30 via-[color-mix(in_srgb,var(--accent)_20%,transparent)] to-transparent" aria-hidden />
        <div className="px-5 pb-5 -mt-8 flex flex-col sm:flex-row sm:items-end gap-4">
          <span className="rounded-full bg-[var(--card)] p-1 self-start"><LevelRing level={xp.level} pct={xp.pct} size={72}><Avatar image={player.image} name={player.name} size="lg" /></LevelRing></span>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-white truncate">{player.name ?? player.username}</h1>
            <p className="text-sm text-[var(--muted-foreground)]">@{player.username ?? "—"} · {xp.tier} · en GameMate desde {since}</p>
          </div>
          <div className="flex items-center gap-2">
            {friendship?.status === "ACCEPTED" ? (
              <Link href={`/friends/${player.id}`} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]">
                <MessageCircle className="w-4 h-4" aria-hidden /> Mensaje
              </Link>
            ) : friendship?.status === "PENDING" ? (
              <span className="text-xs text-[var(--muted-foreground)] px-3 py-1.5 rounded-lg border border-[var(--card-border)]">
                {friendship.senderId === session.user.id ? "Solicitud enviada" : "Te ha enviado solicitud"}
              </span>
            ) : (
              <AddFriendForm targetId={player.id} />
            )}
          </div>
        </div>

        <dl className="grid grid-cols-3 border-t border-[var(--card-border)] text-center">
          <div className="py-3">
            <dt className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">Reputación</dt>
            <dd className="text-white font-semibold inline-flex items-center gap-1"><Star className="w-4 h-4 text-yellow-400" aria-hidden />{player.reputation.toFixed(1)} <span className="text-xs text-[var(--muted-foreground)] font-normal">({player.reputationCount})</span></dd>
          </div>
          <div className="py-3 border-x border-[var(--card-border)]">
            <dt className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">Parties</dt>
            <dd className="text-white font-semibold">{player._count.partyMembers}</dd>
          </div>
          <div className="py-3">
            <dt className="text-[11px] uppercase tracking-wide text-[var(--muted-foreground)]">Juntos</dt>
            <dd className="text-white font-semibold inline-flex items-center gap-1"><Users className="w-4 h-4 text-[var(--accent)]" aria-hidden />{partiesTogether}</dd>
          </div>
        </dl>
      </section>

      {player.bio && <p className="text-sm text-[var(--muted-foreground)] px-1">{player.bio}</p>}

      {(gp?.voicePref || gp?.goal || gp?.overallLevel) && (
        <section className="rounded-xl bg-[var(--card)] border border-[var(--card-border)] p-5">
          <h2 className="font-semibold text-white mb-3">Cómo juega</h2>
          <PlayStyleChips voicePref={gp?.voicePref} goal={gp?.goal} overallLevel={gp?.overallLevel} />
        </section>
      )}

      <section className="rounded-xl bg-[var(--card)] border border-[var(--card-border)] p-5">
        <h2 className="font-semibold text-white mb-3">Sus juegos</h2>
        {player.userGames.length > 0 ? (
          <>
            <ul className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {player.userGames.map(({ game }) => (
                <li key={game.id}>
                  <div className="aspect-[3/4] rounded-lg overflow-hidden border border-[var(--card-border)] bg-[var(--muted)]">
                    {igdbCover(game.coverImageId) ? (
                      <img src={igdbCover(game.coverImageId)!} alt={`Portada de ${game.name}`} loading="lazy" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-2 text-center text-[11px] text-[var(--muted-foreground)]">{game.name}</div>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-white truncate" title={game.name}>{game.name}</p>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[10px] text-[var(--muted-foreground)]">Portadas de <a href="https://www.igdb.com" target="_blank" rel="noopener" className="underline">IGDB.com</a></p>
          </>
        ) : (
          <p className="text-sm text-[var(--muted-foreground)]">Todavía no ha añadido sus juegos.</p>
        )}
      </section>

      {player.gameProfiles.length > 0 && (
        <section className="rounded-xl bg-[var(--card)] border border-[var(--card-border)] p-5">
          <h2 className="font-semibold text-white mb-3">En GameMate juega a</h2>
          <ul className="flex flex-wrap gap-2">
            {player.gameProfiles.map((p) => (
              <li key={p.game} className="flex items-center gap-2 rounded-lg border border-[var(--card-border)] bg-[var(--muted)] pr-3">
                <GameIcon game={p.game} size="sm" />
                <span className="text-sm text-white">{GAME_LABELS[p.game]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <LevelCard info={xp} own={false} />

      {player.badges.length > 0 && (
        <section className="rounded-xl bg-[var(--card)] border border-[var(--card-border)] p-5">
          <h2 className="font-semibold text-white mb-3">Insignias</h2>
          <ul className="flex flex-wrap gap-2">
            {player.badges.map(({ badge }) => (
              <li key={badge}><Badge variant="warning">{BADGE_INFO[badge].emoji} {BADGE_INFO[badge].label}</Badge></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
