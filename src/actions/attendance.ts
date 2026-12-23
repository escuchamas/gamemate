"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireOwner, logModAction } from "@/lib/staff";
import { isValidSchedule, recentSessionDates } from "@/lib/schedule";
import { createNotification } from "@/lib/notifications";
import { sendNoticeEmails } from "@/lib/emails";
import { XP_RULES } from "@/lib/xp";

export type AttendanceResult = { error?: string; success?: string };

// Solo el dueño: marca quién estuvo en la sesión de una party semanal. Los marcados reciben su
// experiencia (party completada + evento); desmarcar corrige un error y la retira. Todo queda en Registro.
export async function saveAttendanceAction(partyId: string, _: AttendanceResult, fd: FormData): Promise<AttendanceResult> {
  const owner = await requireOwner();
  const party = await prisma.party.findUnique({ where: { id: partyId }, select: { name: true, weeklyDay: true, weeklyTime: true, members: { select: { userId: true } } } });
  if (!party || !isValidSchedule(party.weeklyDay, party.weeklyTime)) return { error: "Solo en parties semanales." };
  const date = String(fd.get("date") ?? "");
  // Solo sesiones que ya han tocado (hoy o las 3 anteriores): ni fechas futuras ni días que no toca
  if (!recentSessionDates(party.weeklyDay!).includes(date)) return { error: "Esa fecha no es una sesión reciente de esta party." };
  const members = new Set(party.members.map((m) => m.userId));
  const chosen = new Set(fd.getAll("u").map(String).filter((u) => members.has(u)));

  const before = await prisma.eventAttendance.findMany({ where: { partyId, sessionDate: date }, select: { userId: true } });
  const had = new Set(before.map((b) => b.userId));
  const added = [...chosen].filter((u) => !had.has(u));
  const removed = [...had].filter((u) => !chosen.has(u));

  await prisma.$transaction([
    prisma.eventAttendance.createMany({ data: added.map((userId) => ({ partyId, userId, sessionDate: date, grantedById: owner.userId })), skipDuplicates: true }),
    prisma.eventAttendance.deleteMany({ where: { partyId, sessionDate: date, userId: { in: removed } } }),
  ]);
  if (added.length || removed.length) {
    await logModAction({ actorId: owner.userId, action: "GRANT_XP", targetPartyId: partyId, targetLabel: `${party.name} · sesión ${date}`,
      reason: `Asistencia: +${added.length} otorgadas${removed.length ? `, ${removed.length} retiradas` : ""}` });
  }
  const xp = XP_RULES.played + XP_RULES.official;
  await Promise.all(added.map((userId) => createNotification({ userId, type: "XP_GRANTED", title: `+${xp} XP por la sesión de «${party.name}»`,
    body: "Gracias por venir. Si te apetece, valora a tus compañeros o agrégalos para la próxima.", link: `/parties/${partyId}` }).catch(() => {})));
  if (added.length) await sendNoticeEmails(added, { kind: "parties", subject: `+${xp} XP por venir a «${party.name}»`, title: "¡Gracias por venir!",
    paragraphs: [`Has estado en la sesión de «${party.name}» y ya tienes tus +${xp} XP.`, "Nos vemos en la próxima: guarda la fecha y trae a quien quieras."], cta: { href: `/parties/${partyId}`, label: "Ver la party" } }).catch(() => {});

  revalidatePath(`/parties/${partyId}`);
  return { success: added.length || removed.length ? `Guardado: ${added.length} con experiencia${removed.length ? `, ${removed.length} retiradas` : ""}.` : "Sin cambios." };
}
