import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { Avatar } from "@/components/ui/avatar";
import { GameIcon } from "@/components/game-icon";
import { isValidSchedule, relativeSession } from "@/lib/schedule";
import { formatRelativeTime } from "@/lib/utils";
import { MessageCircle, UserPlus, Mic, ChevronRight } from "lucide-react";
import { getXpFor } from "@/lib/xp";
import { LevelRing } from "@/components/profile/level-ring";

const DAY = 24 * 60 * 60 * 1000;
type Who = { id: string; name: string | null; username: string | null; image: string | null };
const nameOf = (u: Who) => u.name ?? u.username ?? "Jugador";

// Columna derecha (PC ancho): tus salas de party, chats y amigos
export async function SideRight({ userId, friendRequests }: { userId: string; friendRequests: number }) {
  const who = { id: true, name: true, username: true, image: true } as const;
  const [rooms, dms, unread, friendships, xp, meUser] = await Promise.all([
    prisma.party.findMany({
      where: { status: { not: "CLOSED" }, members: { some: { userId } } },
      select: { id: true, name: true, game: true, maxPlayers: true, status: true, weeklyDay: true, weeklyTime: true, _count: { select: { members: true } } },
      orderBy: { updatedAt: "desc" }, take: 4,
    }),
    prisma.directMessage.findMany({
      where: { OR: [{ senderId: userId }, { receiverId: userId }] },
      select: { senderId: true, content: true, createdAt: true, sender: { select: who }, receiver: { select: who } },
      orderBy: { createdAt: "desc" }, take: 40,
    }),
    prisma.directMessage.groupBy({ by: ["senderId"], where: { receiverId: userId, read: false }, _count: { _all: true } }),
    prisma.friendship.findMany({
      where: { status: "ACCEPTED", OR: [{ senderId: userId }, { receiverId: userId }] },
      select: { sender: { select: { ...who, lastSeenAt: true } }, receiver: { select: { ...who, lastSeenAt: true } }, senderId: true },
      take: 50,
    }),
    getXpFor(userId),
    prisma.user.findUnique({ where: { id: userId }, select: who }),
  ]);

  const unreadBy = new Map(unread.map((u) => [u.senderId, u._count._all]));
  const seen = new Set<string>();
  const chats = dms.flatMap((m) => {
    const other = m.senderId === userId ? m.receiver : m.sender;
    if (seen.has(other.id)) return [];
    seen.add(other.id);
    return [{ other, last: m.content, at: m.createdAt, mine: m.senderId === userId, unread: unreadBy.get(other.id) ?? 0 }];
  }).slice(0, 4);

  const friends = friendships
    .map((f) => (f.senderId === userId ? f.receiver : f.sender))
    .sort((a, b) => (b.lastSeenAt?.getTime() ?? 0) - (a.lastSeenAt?.getTime() ?? 0))
    .slice(0, 8);
  const now = Date.now();
  const voice = !!process.env.LIVEKIT_URL;

  return (
    <div className="flex flex-col gap-4">
      {meUser && (
        <Link href="/profile" className="side-card side-me" aria-label={`Tu nivel: ${xp.level}`}>
          <LevelRing level={xp.level} pct={xp.pct} size={52}><Avatar image={meUser.image} name={nameOf(meUser)} size="md" /></LevelRing>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-white">{nameOf(meUser)}</span>
            <span className="block text-[11px] text-[var(--muted-foreground)]">{xp.tier} · {xp.xp} XP</span>
            <span className="lvl-bar lvl-bar--sm mt-1.5" aria-hidden><span style={{ width: `${Math.max(xp.pct, 2)}%` }} /></span>
          </span>
        </Link>
      )}
      <section className="side-card" aria-labelledby="sr-rooms">
        <div className="side-card-head"><h2 id="sr-rooms">Tus salas</h2><Link href="/parties?tab=mine" className="side-more">Ver todas</Link></div>
        {rooms.length === 0 ? (
          <p className="side-empty">Aún no estás en ninguna party. <Link href="/descubrir" className="text-[var(--accent)]">Descubre una</Link></p>
        ) : (
          <ul className="flex flex-col gap-1">
            {rooms.map((r) => (
              <li key={r.id}>
                <Link href={`/parties/${r.id}`} className="side-row">
                  <GameIcon game={r.game} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-white">{r.name}</span>
                    <span className="block truncate text-[11px] text-[var(--muted-foreground)]">
                      {r._count.members}/{r.maxPlayers} jugadores
                      {isValidSchedule(r.weeklyDay, r.weeklyTime) && ` · ${relativeSession(r.weeklyDay, r.weeklyTime!)}`}
                    </span>
                  </span>
                  {voice ? <Mic className="w-3.5 h-3.5 text-[var(--muted-foreground)]" aria-label="Con sala de voz" /> : <ChevronRight className="w-4 h-4 text-[var(--muted-foreground)]" aria-hidden />}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="side-card" aria-labelledby="sr-chats">
        <div className="side-card-head"><h2 id="sr-chats">Chats</h2></div>
        {chats.length === 0 ? (
          <p className="side-empty">Sin mensajes todavía. Escribe a un amigo desde su perfil.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {chats.map((c) => (
              <li key={c.other.id}>
                <Link href={`/friends/${c.other.id}`} className="side-row">
                  <Avatar image={c.other.image} name={nameOf(c.other)} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className={`truncate text-sm ${c.unread ? "text-white font-semibold" : "text-white"}`}>{nameOf(c.other)}</span>
                      <span className="text-[10px] text-[var(--muted-foreground)] flex-shrink-0">{formatRelativeTime(c.at)}</span>
                    </span>
                    <span className="block truncate text-[11px] text-[var(--muted-foreground)]">{c.mine ? "Tú: " : ""}{c.last}</span>
                  </span>
                  {c.unread > 0 && <span className="side-badge" aria-label={`${c.unread} sin leer`}>{c.unread}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="side-card" aria-labelledby="sr-friends">
        <div className="side-card-head">
          <h2 id="sr-friends">Amigos</h2>
          <Link href="/friends" className="side-more">
            {friendRequests > 0 ? <span className="inline-flex items-center gap-1"><UserPlus className="w-3.5 h-3.5" aria-hidden />{friendRequests} {friendRequests === 1 ? "solicitud" : "solicitudes"}</span> : "Gestionar"}
          </Link>
        </div>
        {friends.length === 0 ? (
          <p className="side-empty">Juega una party y añade a quien te caiga bien.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {friends.map((f) => {
              const today = !!f.lastSeenAt && now - f.lastSeenAt.getTime() < DAY;
              return (
                <li key={f.id} className="side-row side-row--friend">
                  <Link href={`/players/${f.id}`} className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="relative flex-shrink-0">
                      <Avatar image={f.image} name={nameOf(f)} size="sm" />
                      {today && <span className="side-dot" aria-hidden />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm text-white">{nameOf(f)}</span>
                      <span className="block truncate text-[11px] text-[var(--muted-foreground)]">
                        {today ? "Activo hoy" : f.lastSeenAt ? `Visto ${formatRelativeTime(f.lastSeenAt)}` : "Sin actividad"}
                      </span>
                    </span>
                  </Link>
                  <Link href={`/friends/${f.id}`} className="side-icon-btn" aria-label={`Escribir a ${nameOf(f)}`}><MessageCircle className="w-4 h-4" aria-hidden /></Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
