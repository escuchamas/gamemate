"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/admin";
import { requirePerm, isStaffUser, logModAction, appealToken, getStaff } from "@/lib/staff";
import { sendBanEmail, sendNoticeEmails } from "@/lib/emails";
import { SITE_URL } from "@/lib/seo";
import { createNotification } from "@/lib/notifications";

export async function markContactReadAction(id: string): Promise<void> {
  await requireAdmin();
  await prisma.contactMessage.update({ where: { id }, data: { read: true } });
  revalidatePath("/admin");
}

export async function deleteContactAction(id: string): Promise<void> {
  await requireAdmin();
  await prisma.contactMessage.delete({ where: { id } });
  revalidatePath("/admin");
}

export async function markSuggestionReadAction(id: string): Promise<void> {
  await requireAdmin();
  await prisma.suggestion.update({ where: { id }, data: { read: true } });
  revalidatePath("/admin");
}

export async function updateSuggestionStatusAction(id: string, status: string): Promise<void> {
  await requireAdmin();
  await prisma.suggestion.update({
    where: { id },
    data: { status: status as any, read: true },
  });
  revalidatePath("/admin");
}

export type ModResult = { error?: string; success?: string };

// Banear: permiso «ban», motivo obligatorio, nunca contra alguien del equipo (salvo el dueño), queda registrado
// y el baneado recibe un correo con enlace para dar su versión.
export async function banUserAction(userId: string, reason: string): Promise<ModResult> {
  const staff = await requirePerm("ban");
  const finalReason = reason.trim();
  if (finalReason.length < 5) return { error: "Escribe el motivo del baneo." };
  if (userId === staff.userId) return { error: "No puedes banearte a ti mismo." };
  if (!staff.owner && (await isStaffUser(userId))) return { error: "Un moderador no puede banear a alguien del equipo." };

  const user = await prisma.user.update({
    where: { id: userId },
    data: { banned: true, banReason: finalReason },
    select: { email: true, name: true, username: true },
  });
  await logModAction({ actorId: staff.userId, action: "BAN", targetUserId: userId, targetLabel: user.username ?? user.name ?? userId, reason: finalReason });

  // Sus parties abiertas no pueden quedarse con un líder que ya no puede entrar: se cierran (sin dar
  // experiencia) y se avisa a los miembros sin contar el motivo, que es privado.
  const hosted = await prisma.party.findMany({ where: { creatorId: userId, status: { not: "CLOSED" } }, select: { id: true, name: true, members: { select: { userId: true } } } });
  if (hosted.length) {
    await prisma.party.updateMany({ where: { id: { in: hosted.map((h) => h.id) } }, data: { status: "CLOSED", closedAt: new Date(), closedByStaff: true } });
    for (const h of hosted) {
      await logModAction({ actorId: staff.userId, action: "CLOSE_PARTY", targetPartyId: h.id, targetLabel: h.name, reason: "Cerrada automáticamente: su líder ha sido suspendido" });
      await Promise.all(h.members.filter((m) => m.userId !== userId).map((m) => createNotification({
        userId: m.userId, type: "PARTY_CLOSED", title: `«${h.name}» se ha cerrado`,
        body: "Su líder ya no está disponible. Sentimos el corte: busca otra party o crea la tuya con la misma gente.", link: "/parties",
      }).catch(() => {})));
      const others = h.members.map((m) => m.userId).filter((id) => id !== userId);
      if (others.length) await sendNoticeEmails(others, { kind: "transactional", subject: `«${h.name}» se ha cerrado`, title: `«${h.name}» se ha cerrado`,
        paragraphs: ["Su líder ya no está disponible, así que hemos cerrado la party. Sentimos el corte: puedes crear una nueva con la misma gente desde tu historial."], cta: { href: "/history", label: "Ver mi historial" } });
    }
  }
  revalidatePath("/admin/users");
  revalidatePath("/admin/registro");
  try {
    await sendBanEmail(user, { reason: finalReason, appealUrl: `${SITE_URL}/es/replica?t=${encodeURIComponent(appealToken(userId))}` });
  } catch {
    // El baneo no depende del correo
  }
  return { success: "Baneado. Le ha llegado un correo con enlace para dar su versión." };
}

export async function unbanUserAction(userId: string): Promise<void> {
  const staff = await requirePerm("ban");
  const user = await prisma.user.update({ where: { id: userId }, data: { banned: false, banReason: null }, select: { name: true, username: true } });
  await logModAction({ actorId: staff.userId, action: "UNBAN", targetUserId: userId, targetLabel: user.username ?? user.name ?? userId, reason: "Desbaneo manual" });
  revalidatePath("/admin/users");
  revalidatePath("/admin/registro");
}

export async function resolveReportAction(id: string, status: "REVIEWED" | "RESOLVED_ACTION" | "RESOLVED_NO_ACTION"): Promise<void> {
  if (!(await getStaff())) throw new Error("Unauthorized");
  await prisma.report.update({ where: { id }, data: { status } });
  revalidatePath("/admin/reports");
}

// Borrar mensajes denunciados: quien puede banear; queda en el registro con el texto borrado
export async function deleteMessageAction(id: string): Promise<void> {
  const staff = await requirePerm("ban");
  const m = await prisma.message.findUnique({ where: { id }, select: { content: true, userId: true, user: { select: { username: true, name: true } } } });
  if (!m) return;
  await prisma.message.delete({ where: { id } });
  await logModAction({ actorId: staff.userId, action: "DELETE_MESSAGE", targetUserId: m.userId, targetLabel: m.user.username ?? m.user.name ?? m.userId, reason: `Mensaje de party borrado desde reportes: «${m.content.slice(0, 300)}»` });
  revalidatePath("/admin/reports");
}

export async function deleteDirectMessageAction(id: string): Promise<void> {
  const staff = await requirePerm("ban");
  const m = await prisma.directMessage.findUnique({ where: { id }, select: { content: true, senderId: true, sender: { select: { username: true, name: true } } } });
  if (!m) return;
  await prisma.directMessage.delete({ where: { id } });
  await logModAction({ actorId: staff.userId, action: "DELETE_MESSAGE", targetUserId: m.senderId, targetLabel: m.sender.username ?? m.sender.name ?? m.senderId, reason: `Mensaje privado borrado desde reportes: «${m.content.slice(0, 300)}»` });
  revalidatePath("/admin/reports");
}

async function partyForMod(partyId: string, reason: string) {
  const staff = await requirePerm("deleteParties");
  const why = reason.trim();
  if (why.length < 10) return { error: "Explica el motivo (al menos 10 caracteres). Queda en el registro." } as const;
  const party = await prisma.party.findUnique({ where: { id: partyId }, select: { name: true, creatorId: true, creator: { select: { username: true, name: true } }, members: { select: { userId: true } } } });
  if (!party) return { error: "Esa party ya no existe." } as const;
  if (!staff.owner && (await isStaffUser(party.creatorId))) return { error: "Las parties del equipo solo las gestiona el dueño." } as const;
  return { staff, why, party, label: `${party.name} (de ${party.creator.username ?? party.creator.name ?? "?"})` } as const;
}

// Transparencia: los miembros saben qué ha pasado y por qué; el líder puede responder por el contacto
async function notifyPartyMod(party: { name: string; creatorId: string; members: { userId: string }[] }, verb: "cerrado" | "retirado", why: string) {
  const ids = new Set([party.creatorId, ...party.members.map((m) => m.userId)]);
  await Promise.all([...ids].map((uid) => createNotification({
    userId: uid, type: "PARTY_MODERATED",
    title: `El equipo de moderación ha ${verb} «${party.name}»`,
    body: `Motivo: ${why.slice(0, 300)}${uid === party.creatorId ? " · Si crees que es un error, escríbenos desde Contacto y lo revisamos." : ""}`,
    link: uid === party.creatorId ? "/contact" : "/parties",
  }).catch(() => {})));
  await sendNoticeEmails([party.creatorId], { kind: "transactional", subject: `Tu party «${party.name}» ha sido ${verb === "cerrado" ? "cerrada" : "retirada"}`,
    title: `Hemos ${verb} tu party «${party.name}»`, paragraphs: [`Motivo: ${why}`, "Si crees que es un error, cuéntanoslo y una persona del equipo lo revisará."], cta: { href: "/contact", label: "Dar mi versión" } });
  const others = party.members.map((m) => m.userId).filter((id) => id !== party.creatorId);
  if (others.length) await sendNoticeEmails(others, { kind: "transactional", subject: `«${party.name}» ya no está disponible`,
    title: `«${party.name}» ya no está disponible`, paragraphs: ["El equipo de moderación ha tenido que cerrar esta party. No es nada contra ti: hay muchas más esperando jugadores."], cta: { href: "/parties", label: "Buscar otra party" } });
}

export async function closePartyAdminAction(partyId: string, reason: string): Promise<ModResult> {
  const r = await partyForMod(partyId, reason);
  if ("error" in r) return { error: r.error };
  await prisma.party.update({ where: { id: partyId }, data: { status: "CLOSED", closedAt: new Date(), closedByStaff: true } });
  await logModAction({ actorId: r.staff.userId, action: "CLOSE_PARTY", targetPartyId: partyId, targetLabel: r.label, reason: r.why });
  await notifyPartyMod(r.party, "cerrado", r.why);
  revalidatePath("/admin/parties");
  return { success: "Party cerrada." };
}

export async function deletePartyAdminAction(partyId: string, reason: string): Promise<ModResult> {
  const r = await partyForMod(partyId, reason);
  if ("error" in r) return { error: r.error };
  await notifyPartyMod(r.party, "retirado", r.why);
  const proposals = await prisma.partyKickProposal.findMany({ where: { partyId }, select: { id: true } });
  await prisma.$transaction([
    prisma.kickVoteRecord.deleteMany({ where: { proposalId: { in: proposals.map(p => p.id) } } }),
    prisma.partyKickProposal.deleteMany({ where: { partyId } }),
    prisma.partyJoinRequest.deleteMany({ where: { partyId } }),
    prisma.message.deleteMany({ where: { partyId } }),
    prisma.partyRule.deleteMany({ where: { partyId } }),
    prisma.partyMember.deleteMany({ where: { partyId } }),
    prisma.party.delete({ where: { id: partyId } }),
  ]);
  await logModAction({ actorId: r.staff.userId, action: "DELETE_PARTY", targetPartyId: partyId, targetLabel: r.label, reason: r.why });
  revalidatePath("/admin/parties");
  revalidatePath("/admin/registro");
  return { success: "Party borrada." };
}
