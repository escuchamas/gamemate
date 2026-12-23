import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Avatar } from "@/components/ui/avatar";
import { Link } from "@/i18n/navigation";
import {
  acceptFriendRequestAction,
  rejectFriendRequestAction,
} from "@/actions/friends";
import { Search } from "lucide-react";
import { AddFriendForm } from "./add-friend-form";
import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";

// Página privada o de acceso: fuera de Google
export const metadata: Metadata = { title: "Amigos", robots: NOINDEX };

interface Props {
  searchParams: Promise<{ q?: string }>;
}

export default async function FriendsPage({ searchParams }: Props) {
  const session = await auth();
  if (!session) redirect("/login");

  const { q } = await searchParams;

  const [friendships, pendingReceived, pendingSent] = await Promise.all([
    prisma.friendship.findMany({
      where: {
        status: "ACCEPTED",
        OR: [{ senderId: session.user.id }, { receiverId: session.user.id }],
      },
      include: {
        sender: { select: { id: true, name: true, username: true, image: true, reputation: true, lastSeenAt: true } },
        receiver: { select: { id: true, name: true, username: true, image: true, reputation: true, lastSeenAt: true } },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.friendship.findMany({
      where: { receiverId: session.user.id, status: "PENDING" },
      select: {
        id: true,
        note: true,
        sender: { select: { id: true, name: true, username: true, image: true, reputation: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.friendship.findMany({
      where: { senderId: session.user.id, status: "PENDING" },
      select: { receiverId: true },
    }),
  ]);

  const unreadCounts = await prisma.directMessage.groupBy({
    by: ["senderId"],
    where: { receiverId: session.user.id, read: false },
    _count: true,
  });
  const unreadMap = new Map(unreadCounts.map((u) => [u.senderId, u._count]));

  // Último mensaje de cada conversación (como WhatsApp: la lista se ordena por el más reciente)
  const me = session.user.id;
  const recent = await prisma.directMessage.findMany({
    where: { OR: [{ senderId: me }, { receiverId: me }] },
    orderBy: { createdAt: "desc" },
    take: 600,
    select: { senderId: true, receiverId: true, content: true, createdAt: true, fromStaff: true },
  });
  const lastBy = new Map<string, (typeof recent)[number]>();
  for (const m of recent) {
    const other = m.senderId === me ? m.receiverId : m.senderId;
    if (!lastBy.has(other)) lastBy.set(other, m);
  }
  // Conversaciones abiertas por el equipo de moderación con quien no es tu amigo (para poder contestar)
  const staffThreadIds = [...new Set(recent.filter((m) => m.fromStaff && m.receiverId === me).map((m) => m.senderId))];

  const friendIds = new Set(
    friendships.map((f) => f.senderId === session.user.id ? f.receiverId : f.senderId)
  );
  const pendingSentIds = new Set(pendingSent.map((p) => p.receiverId));
  const pendingReceivedIds = new Set(pendingReceived.map((p) => p.sender.id));

  // Search results — excludes existing friends, shows pending + strangers
  let searchResults: { id: string; name: string | null; username: string | null; image: string | null; reputation: number }[] = [];
  if (q && q.trim().length >= 2) {
    searchResults = await prisma.user.findMany({
      where: {
        AND: [
          { id: { not: session.user.id } },
          { id: { notIn: Array.from(friendIds) } }, // exclude existing friends
          {
            OR: [
              { name: { contains: q.trim(), mode: "insensitive" } },
              { username: { contains: q.trim(), mode: "insensitive" } },
            ],
          },
        ],
      },
      select: { id: true, name: true, username: true, image: true, reputation: true },
      take: 10,
    });
  }

  type Person = { id: string; name: string | null; username: string | null; image: string | null; lastSeenAt?: Date | null };
  const friendsList: { person: Person; staff?: boolean }[] = friendships.map((f) => ({ person: f.senderId === me ? f.receiver : f.sender }));
  const staffPeople = staffThreadIds.filter((id) => !friendIds.has(id)).length
    ? await prisma.user.findMany({ where: { id: { in: staffThreadIds.filter((id) => !friendIds.has(id)) } }, select: { id: true, name: true, username: true, image: true, lastSeenAt: true } })
    : [];
  const chats = [...friendsList, ...staffPeople.map((p) => ({ person: p, staff: true }))]
    .map((c) => ({ ...c, last: lastBy.get(c.person.id), unread: unreadMap.get(c.person.id) ?? 0 }))
    .sort((a, b) => (b.last?.createdAt.getTime() ?? 0) - (a.last?.createdAt.getTime() ?? 0));
  const searching = !!q && q.trim().length >= 2;

  return (
    <div className="max-w-2xl w-full min-w-0 mx-auto flex flex-col gap-4 -mx-4 sm:mx-auto">
      <div className="px-4 sm:px-0 flex flex-col gap-3">
        <h1 className="text-2xl font-bold text-white">Chats</h1>
        <form method="GET" role="search" className="chat-search">
          <Search className="w-4 h-4 text-[var(--muted-foreground)]" aria-hidden />
          <input name="q" defaultValue={q ?? ""} placeholder="Buscar jugadores por nombre o @usuario" autoComplete="off" aria-label="Buscar jugadores" />
          {q && <Link href="/friends" className="text-xs text-[var(--muted-foreground)]">Cancelar</Link>}
        </form>
      </div>

      {searching && (
        <section aria-label="Resultados" className="chat-list">
          {searchResults.length === 0 ? (
            <p className="px-4 py-3 text-sm text-[var(--muted-foreground)]">Nadie encontrado para «{q}».</p>
          ) : searchResults.map((user) => (
            <div key={user.id} className="chat-row">
              <Link href={`/players/${user.id}`} className="flex items-center gap-3 min-w-0 flex-1">
                <Avatar image={user.image} name={user.name} size="md" />
                <span className="min-w-0">
                  <span className="chat-name">{user.name ?? "—"}</span>
                  <span className="chat-prev">@{user.username ?? "—"}</span>
                </span>
              </Link>
              {pendingSentIds.has(user.id) ? <span className="text-xs text-[var(--muted-foreground)]">Enviada</span>
                : pendingReceivedIds.has(user.id) ? <span className="text-xs text-orange-300">Te la envió ↓</span>
                : <AddFriendForm targetId={user.id} />}
            </div>
          ))}
        </section>
      )}
      {q && q.trim().length < 2 && <p className="px-4 text-xs text-[var(--muted-foreground)]">Escribe al menos 2 caracteres.</p>}

      {pendingReceived.length > 0 && (
        <section aria-labelledby="req-h" className="flex flex-col gap-1">
          <h2 id="req-h" className="px-4 sm:px-0 text-xs font-semibold uppercase tracking-wider text-orange-300">Solicitudes · {pendingReceived.length}</h2>
          <div className="chat-list">
            {pendingReceived.map((f) => (
              <div key={f.id} className="chat-row">
                <Link href={`/players/${f.sender.id}`} className="flex items-center gap-3 min-w-0 flex-1">
                  <Avatar image={f.sender.image} name={f.sender.name} size="md" />
                  <span className="min-w-0">
                    <span className="chat-name">{f.sender.name}</span>
                    <span className="chat-prev">{f.note ? `«${f.note}»` : "Quiere ser tu amigo"}</span>
                  </span>
                </Link>
                <div className="flex gap-1.5 flex-shrink-0">
                  <form action={acceptFriendRequestAction.bind(null, f.id)}><button className="chat-btn chat-btn--ok">Aceptar</button></form>
                  <form action={rejectFriendRequestAction.bind(null, f.id)}><button className="chat-btn" aria-label={`Rechazar a ${f.sender.name ?? "este jugador"}`}>✕</button></form>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section aria-label="Conversaciones" className="chat-list">
        {chats.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-white font-medium">Aún no tienes chats</p>
            <p className="text-sm text-[var(--muted-foreground)] mt-1">Busca a alguien arriba o añade a tus compañeros desde el <Link href="/history" className="text-orange-400 hover:underline">historial de parties</Link>.</p>
          </div>
        ) : chats.map(({ person, last, unread, staff }) => {
          const mine = last?.senderId === me;
          return (
            <Link key={person.id} href={`/friends/${person.id}`} className={`chat-row chat-row--link ${unread ? "chat-row--unread" : ""}`}>
              <Avatar image={person.image} name={person.name} size="md" className="flex-shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="chat-name">{person.name ?? person.username ?? "—"}{staff && <span className="chat-staff">Moderación</span>}</span>
                  {last && <time className="chat-time" dateTime={last.createdAt.toISOString()}>{chatTime(last.createdAt)}</time>}
                </span>
                <span className="flex items-center justify-between gap-2">
                  <span className="chat-prev">{last ? <>{mine && <span className="text-sky-300">Tú: </span>}{last.content}</> : <span className="italic">Di hola 👋</span>}</span>
                  {unread > 0 && <span className="chat-badge" aria-label={`${unread} sin leer`}>{unread}</span>}
                </span>
              </span>
            </Link>
          );
        })}
      </section>
    </div>
  );
}

// Hora al estilo WhatsApp: hoy → 22:41 · ayer → «Ayer» · esta semana → día · antes → 12/12/26
function chatTime(d: Date): string {
  const tz = "Europe/Madrid";
  const day = (x: Date) => x.toLocaleDateString("es-ES", { timeZone: tz });
  const now = new Date();
  if (day(d) === day(now)) return d.toLocaleTimeString("es-ES", { timeZone: tz, hour: "2-digit", minute: "2-digit" });
  if (day(d) === day(new Date(now.getTime() - 86_400_000))) return "Ayer";
  if (now.getTime() - d.getTime() < 6 * 86_400_000) return d.toLocaleDateString("es-ES", { timeZone: tz, weekday: "long" });
  return d.toLocaleDateString("es-ES", { timeZone: tz, day: "2-digit", month: "2-digit", year: "2-digit" });
}
