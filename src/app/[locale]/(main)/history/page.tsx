import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import { GAME_LABELS, SKILL_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import { sendFriendRequestAction } from "@/actions/friends";
import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";
import { GameIcon } from "@/components/game-icon";
import { RatePlayerButton } from "../parties/[id]/rate-player-button";
import { completedFor, oneXpPerDay, verificationOf, XP_RULES } from "@/lib/xp";
import { VerifyButton } from "@/components/party/verify-button";
import { VERIFY_DAYS } from "@/lib/xp";

// Página privada o de acceso: fuera de Google
export const metadata: Metadata = { title: "Historial", robots: NOINDEX };

export default async function HistoryPage() {
  const session = await auth();
  if (!session) redirect("/login");

  const memberships = await prisma.partyMember.findMany({
    where: { userId: session.user.id },
    orderBy: { joinedAt: "desc" },
    include: {
      party: {
        include: {
          members: {
            include: {
              user: { select: { id: true, name: true, username: true, image: true, reputation: true } },
            },
          },
        },
      },
    },
  });

  // Experiencia: completadas (confirmadas por ≥50 % y por mí) y, de ellas, una al día como mucho
  const completedIds = new Set(memberships.filter((m) => completedFor(m.party, m)).map((m) => m.party.id));
  const countedIds = oneXpPerDay(memberships.filter((m) => completedIds.has(m.party.id)).map((m) => m.party));

  // Get existing friendships to know who's already a friend
  const friendships = await prisma.friendship.findMany({
    where: {
      OR: [
        { senderId: session.user.id },
        { receiverId: session.user.id },
      ],
    },
  });

  // Valoraciones que ya he dado (para mostrar «Valorado · Editar» en vez de pedirlo otra vez)
  const myRatings = await prisma.rating.findMany({
    where: { raterId: session.user.id, partyId: { in: memberships.map((m) => m.party.id) } },
    select: { ratedId: true, partyId: true, overallRating: true, levelMatch: true, friendliness: true, funFactor: true, reliability: true, comment: true },
  });
  const ratingKey = (partyId: string, userId: string) => `${partyId}:${userId}`;
  const ratingBy = new Map(myRatings.map((r) => [ratingKey(r.partyId ?? "", r.ratedId), r]));

  const friendMap = new Map(
    friendships.map((f) => {
      const otherId = f.senderId === session.user.id ? f.receiverId : f.senderId;
      return [otherId, f];
    })
  );

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold text-white">Historial de parties</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">
          Todas las parties en las que has participado y la gente con la que jugaste.
        </p>
        <p className="text-xs text-[var(--muted-foreground)] mt-2">
          Cuando el líder da una party por completada, recibes experiencia. Valorar a tus compañeros es opcional: solo si te apetece, y ayuda a que otros encuentren buena gente.
        </p>
      </div>

      {memberships.length === 0 ? (
        <div className="text-center py-16 text-[var(--muted-foreground)]">
          <p className="text-4xl mb-3">🎮</p>
          <p className="font-medium text-white mb-1">Aún no has jugado en ninguna party</p>
          <Link href="/parties" className="text-sm text-orange-400 hover:underline">
            Busca una party
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {memberships.map(({ party, joinedAt, verifiedAt }) => {
            const otherMembers = party.members.filter((m) => m.userId !== session.user.id);
            const closed = party.status === "CLOSED";
            const earned = countedIds.has(party.id);
            const sameDay = completedIds.has(party.id) && !earned;
            const v = verificationOf(party);
            const canVerify = closed && !party.closedByStaff && !!party.closedAt && !verifiedAt && Date.now() - party.closedAt.getTime() < VERIFY_DAYS * 86_400_000;
            const waiting = closed && !party.closedByStaff && !!verifiedAt && !v.reached;
            // Solo valora quien confirmó que jugó
            const canRate = closed && !party.closedByStaff && (!!verifiedAt || !party.closedAt);
            return (
              <div key={party.id} className="rounded-xl bg-[var(--card)] border border-[var(--card-border)] p-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <GameIcon game={party.game} size="sm" />
                    <div>
                      <Link href={`/parties/${party.id}`} className="font-semibold text-white hover:text-orange-400 transition-colors">
                        {party.name}
                      </Link>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        {GAME_LABELS[party.game]} · {SKILL_LABELS[party.skillLevel]}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-xs text-[var(--muted-foreground)]">{formatDate(joinedAt)}</span>
                    {earned ? (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-green-500/15 text-green-300 border border-green-500/30">Completada · +{XP_RULES.played} XP</span>
                    ) : sameDay ? (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--muted)] text-[var(--muted-foreground)] border border-[var(--card-border)]" title="Para evitar el farmeo, solo una party al día da experiencia">Completada · ya sumaste XP ese día</span>
                    ) : canVerify ? (
                      <VerifyButton partyId={party.id} />
                    ) : waiting ? (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-300 border border-orange-500/30">Confirmada · {v.verified}/{v.needed} para la XP</span>
                    ) : closed ? (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--muted)] text-[var(--muted-foreground)] border border-[var(--card-border)]" title="Para dar experiencia: el líder la cierra, confirma al menos la mitad del grupo (y tú), al menos 15 minutos dentro y una al día como mucho">Cerrada · sin XP</span>
                    ) : (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-300 border border-orange-500/30">En curso</span>
                    )}
                  </div>
                </div>

                {otherMembers.length === 0 ? (
                  <p className="text-sm text-[var(--muted-foreground)]">Solo tú en esta party.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    <p className="text-sm text-[var(--muted-foreground)]">Compañeros</p>
                    {otherMembers.map(({ user }) => {
                      const friendship = friendMap.get(user.id);
                      return (
                        <div key={user.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <Avatar image={user.image} name={user.name} size="sm" />
                            <div>
                              <Link href={`/players/${user.id}`} className="text-sm font-medium text-white hover:text-orange-400 transition-colors">
                                {user.name}
                              </Link>
                              <p className="text-xs text-[var(--muted-foreground)]">
                                @{user.username ?? "—"} · <span className="text-yellow-400" aria-hidden>★</span> {user.reputation.toFixed(1)}
                              </p>
                            </div>
                          </div>
                          {canRate && (
                            <RatePlayerButton wide ratedId={user.id} ratedName={user.name ?? "este jugador"} partyId={party.id} existingRating={ratingBy.get(ratingKey(party.id, user.id)) ?? null} />
                          )}
                          <FriendButton userId={user.id} friendship={friendship} />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function FriendButton({
  userId,
  friendship,
}: {
  userId: string;
  friendship: { id: string; status: string; senderId: string } | undefined;
}) {
  if (!friendship) {
    return (
      <form action={sendFriendRequestAction.bind(null, userId)}>
        <button
          type="submit"
          className="px-3 py-1 text-xs rounded-lg bg-[var(--primary)] text-white shadow-[0_3px_0_var(--primary-edge)] active:translate-y-[3px] active:shadow-none hover:bg-[var(--primary-hover)] transition-colors"
        >
          + Añadir amigo
        </button>
      </form>
    );
  }
  if (friendship.status === "ACCEPTED") {
    return <Badge variant="success">Amigos ✓</Badge>;
  }
  return <Badge variant="default">Solicitud pendiente</Badge>;
}
