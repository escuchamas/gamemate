import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Avatar } from "@/components/ui/avatar";
import { Link } from "@/i18n/navigation";
import { DirectChat } from "./direct-chat";
import { markMessagesReadAction, removeFriendAction } from "@/actions/friends";
import type { Metadata } from "next";
import { NOINDEX } from "@/lib/seo";
import { getStaff } from "@/lib/staff";

// Página privada o de acceso: fuera de Google
export const metadata: Metadata = { title: "Mensajes", robots: NOINDEX };

interface Props {
  params: Promise<{ userId: string }>;
}

export default async function DirectMessagePage({ params }: Props) {
  const { userId } = await params;
  const session = await auth();
  if (!session) redirect("/login");

  const [friend, friendship] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, username: true, image: true, reputation: true },
    }),
    prisma.friendship.findFirst({
      where: {
        status: "ACCEPTED",
        OR: [
          { senderId: session.user.id, receiverId: userId },
          { senderId: userId, receiverId: session.user.id },
        ],
      },
    }),
  ]);

  if (!friend) notFound();
  // Sin amistad: solo el equipo con permiso, o quien ha recibido un mensaje del equipo (para contestar)
  let staffMode = false;
  if (!friendship) {
    const [staff, staffThread] = await Promise.all([
      getStaff(),
      prisma.directMessage.findFirst({ where: { senderId: userId, receiverId: session.user.id, fromStaff: true }, select: { id: true } }),
    ]);
    staffMode = !!staff?.perms.message;
    if (!staffMode && !staffThread) redirect("/friends");
  }

  // Mark messages as read
  await markMessagesReadAction(userId);

  const messages = await prisma.directMessage.findMany({
    where: {
      OR: [
        { senderId: session.user.id, receiverId: userId },
        { senderId: userId, receiverId: session.user.id },
      ],
    },
    orderBy: { createdAt: "asc" },
    take: 100,
  });

  return (
    <div className="max-w-2xl mx-auto flex flex-col gap-4 h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="rounded-xl bg-[var(--card)] border border-[var(--card-border)] p-4 flex items-center gap-3">
        <Link href="/friends" aria-label="Volver a chats" className="text-[var(--muted-foreground)] hover:text-white transition-colors text-lg leading-none px-1">
          ←
        </Link>
        <Avatar image={friend.image} name={friend.name} size="md" />
        <div>
          <p className="font-semibold text-white">{friend.name}</p>
          <p className="text-xs text-[var(--muted-foreground)]">@{friend.username ?? "—"} · <span className="text-yellow-400" aria-hidden>★</span> {friend.reputation.toFixed(1)}</p>
          {staffMode && !friendship && <p className="text-[11px] text-amber-300 mt-0.5">Escribes como moderador: el mensaje sale marcado y queda en el registro.</p>}
        </div>
        <details className="ml-auto relative">
          <summary aria-label="Más opciones" className="list-none cursor-pointer px-2 py-1 rounded-lg text-[var(--muted-foreground)] hover:text-white text-xl leading-none [&::-webkit-details-marker]:hidden">⋮</summary>
          <div className="absolute right-0 top-9 z-20 w-48 rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-1 shadow-xl">
            <Link href={`/players/${friend.id}`} className="block px-3 py-2 rounded-lg text-sm text-white hover:bg-[var(--muted)]">Ver perfil</Link>
            {friendship && (
              <form action={removeFriendAction.bind(null, friendship.id)}>
                <button className="w-full text-left px-3 py-2 rounded-lg text-sm text-red-300 hover:bg-[var(--muted)]">Eliminar amigo</button>
              </form>
            )}
          </div>
        </details>
      </div>

      <DirectChat
        friendId={friend.id}
        currentUserId={session.user.id}
        initialMessages={messages.map((m) => ({
          id: m.id,
          senderId: m.senderId,
          content: m.content,
          fromStaff: m.fromStaff,
          createdAt: m.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
