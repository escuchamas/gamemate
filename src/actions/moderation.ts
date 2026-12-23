"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireOwner, verifyAppealToken, logModAction, type Perm } from "@/lib/staff";
import { sendAppealResultEmail } from "@/lib/emails";
import { ADMIN_EMAILS } from "@/lib/admin";

export type Result = { error?: string; success?: string };

// ─── Réplica del baneado (página pública /replica, con el enlace firmado del correo) ───
export async function submitAppealAction(_: Result, fd: FormData): Promise<Result> {
  const userId = verifyAppealToken(String(fd.get("t") ?? ""));
  if (!userId) return { error: "El enlace no es válido o ha caducado. Escríbenos a hola@gamemate.es." };
  const message = String(fd.get("message") ?? "").trim();
  if (message.length < 20) return { error: "Cuéntanos un poco más (al menos 20 caracteres)." };
  if (message.length > 2000) return { error: "Máximo 2000 caracteres." };
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { banned: true } });
  if (!user?.banned) return { error: "Tu cuenta ya no está suspendida." };
  const pending = await prisma.banAppeal.findFirst({ where: { userId, status: "PENDING" }, select: { id: true } });
  if (pending) return { error: "Ya tenemos tu réplica y la estamos revisando." };
  await prisma.banAppeal.create({ data: { userId, message } });
  revalidatePath("/admin/registro");
  return { success: "Recibido. Una persona del equipo lo revisará en 48-72 horas y te responderemos por correo." };
}

// Solo el dueño resuelve réplicas: aceptar levanta el ban; rechazar lo mantiene. Siempre se avisa por correo.
export async function resolveAppealAction(appealId: string, accept: boolean, fd: FormData): Promise<void> {
  const owner = await requireOwner();
  const note = String(fd.get("note") ?? "").trim().slice(0, 1000) || null;
  const appeal = await prisma.banAppeal.findUnique({ where: { id: appealId }, select: { status: true, userId: true, user: { select: { email: true, name: true, username: true } } } });
  if (!appeal || appeal.status !== "PENDING") return;
  await prisma.$transaction([
    prisma.banAppeal.update({ where: { id: appealId }, data: { status: accept ? "ACCEPTED" : "REJECTED", adminNote: note, resolvedAt: new Date() } }),
    ...(accept ? [prisma.user.update({ where: { id: appeal.userId }, data: { banned: false, banReason: null } })] : []),
  ]);
  await logModAction({ actorId: owner.userId, action: accept ? "APPEAL_ACCEPTED" : "APPEAL_REJECTED", targetUserId: appeal.userId,
    targetLabel: appeal.user.username ?? appeal.user.name ?? appeal.userId, reason: note ?? (accept ? "Réplica aceptada" : "Réplica rechazada") });
  try { await sendAppealResultEmail(appeal.user, { accepted: accept, note }); } catch { /* el correo no bloquea */ }
  revalidatePath("/admin/registro");
  revalidatePath("/admin/users");
}

// ─── Equipo: solo el dueño añade, quita y da permisos ───
const FIELD: Record<Perm, "canBan" | "canDeleteParties" | "canMessageAnyone" | "canManageFeatured"> = {
  ban: "canBan", deleteParties: "canDeleteParties", message: "canMessageAnyone", featured: "canManageFeatured",
};

export async function addModeratorAction(_: Result, fd: FormData): Promise<Result> {
  await requireOwner();
  const q = String(fd.get("q") ?? "").trim().replace(/^@/, "");
  if (q.length < 2) return { error: "Escribe su nombre de usuario o su email." };
  const user = await prisma.user.findFirst({
    where: { OR: [{ username: { equals: q, mode: "insensitive" } }, { email: { equals: q, mode: "insensitive" } }] },
    select: { id: true, email: true, banned: true, emailVerified: true, username: true },
  });
  if (!user) return { error: "No encuentro a nadie con ese usuario o email." };
  if (ADMIN_EMAILS.includes(user.email.toLowerCase())) return { error: "Esa cuenta ya es del dueño." };
  if (user.banned) return { error: "Está baneado." };
  if (!user.emailVerified) return { error: "Tiene que verificar su email antes." };
  await prisma.moderator.upsert({ where: { userId: user.id }, create: { userId: user.id }, update: {} });
  revalidatePath("/admin/equipo");
  return { success: `@${user.username ?? q} añadido. Ahora elige qué puede hacer.` };
}

export async function setModeratorPermAction(userId: string, perm: Perm, value: boolean): Promise<void> {
  await requireOwner();
  await prisma.moderator.update({ where: { userId }, data: { [FIELD[perm]]: value } });
  revalidatePath("/admin/equipo");
}

export async function removeModeratorAction(userId: string): Promise<void> {
  await requireOwner();
  await prisma.moderator.delete({ where: { userId } }).catch(() => {});
  revalidatePath("/admin/equipo");
}
