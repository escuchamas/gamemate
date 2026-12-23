import { NextRequest, NextResponse } from "next/server";
import { AccessToken, RoomServiceClient } from "livekit-server-sdk";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Chat de voz de las parties (LiveKit Cloud, plan gratuito: 5.000 minutos-persona al mes).
// Solo los miembros de la party pueden entrar en su sala; la sala admite 10 personas.
export const dynamic = "force-dynamic";

const URL_ = process.env.LIVEKIT_URL?.trim();
const KEY = process.env.LIVEKIT_API_KEY?.trim();
const SECRET = process.env.LIVEKIT_API_SECRET?.trim();

export async function POST(req: NextRequest) {
  if (!URL_ || !KEY || !SECRET) {
    return NextResponse.json({ error: "El chat de voz aún no está activado." }, { status: 503 });
  }
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Inicia sesión" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { partyId?: unknown } | null;
  const partyId = typeof body?.partyId === "string" ? body.partyId : "";
  if (!/^[a-z0-9]{10,40}$/i.test(partyId)) return NextResponse.json({ error: "Party no válida" }, { status: 400 });

  const member = await prisma.partyMember.findUnique({
    where: { partyId_userId: { partyId, userId: session.user.id } },
    select: { user: { select: { id: true, name: true, username: true, image: true, banned: true } }, party: { select: { status: true } } },
  });
  if (!member || member.user.banned) return NextResponse.json({ error: "Solo los miembros de la party pueden entrar en su voz." }, { status: 403 });
  if (member.party.status === "CLOSED") return NextResponse.json({ error: "Esta party está cerrada." }, { status: 403 });

  const room = `party-${partyId}`;
  // Crea la sala con límite de plazas (si ya existe, LiveKit devuelve la existente)
  try {
    const svc = new RoomServiceClient(URL_.replace(/^wss:/, "https:").replace(/^ws:/, "http:"), KEY, SECRET);
    await svc.createRoom({ name: room, maxParticipants: 10, emptyTimeout: 60 });
  } catch (e) {
    console.error("livekit createRoom", e);
  }

  const at = new AccessToken(KEY, SECRET, {
    identity: member.user.id,
    name: member.user.name ?? member.user.username ?? "Jugador",
    metadata: JSON.stringify({ image: member.user.image ?? null }),
    ttl: "3h",
  });
  at.addGrant({ room, roomJoin: true, canPublish: true, canSubscribe: true, canPublishData: false });
  return NextResponse.json({ url: URL_, token: await at.toJwt() }, { headers: { "Cache-Control": "no-store" } });
}
