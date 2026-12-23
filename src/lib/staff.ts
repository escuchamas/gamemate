import { createHmac, timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ADMIN_EMAILS } from "@/lib/admin";

// Equipo de moderación. El dueño (ADMIN_EMAILS) lo puede todo; un moderador, solo lo que tenga activado.
export type Perm = "ban" | "deleteParties" | "message" | "featured";
export type Staff = { userId: string; name: string; owner: boolean; perms: Record<Perm, boolean> };

export const PERM_LABELS: Record<Perm, { label: string; desc: string }> = {
  ban: { label: "Banear", desc: "Banear y desbanear usuarios (con motivo)" },
  deleteParties: { label: "Borrar parties", desc: "Borrar o cerrar parties (con justificación)" },
  message: { label: "Escribir a cualquiera", desc: "Mandar mensajes a usuarios aunque no sean amigos" },
  featured: { label: "Destacados", desc: "Crear y editar los destacados de Inicio" },
};

export const getStaff = cache(async (): Promise<Staff | null> => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;
  const u = await prisma.user.findUnique({
    where: { id },
    select: { name: true, username: true, email: true, emailVerified: true, banned: true,
      moderator: { select: { canBan: true, canDeleteParties: true, canMessageAnyone: true, canManageFeatured: true } } },
  });
  if (!u || !u.emailVerified || u.banned) return null;
  const name = u.name ?? u.username ?? "Staff";
  if (ADMIN_EMAILS.includes(u.email.toLowerCase())) {
    return { userId: id, name, owner: true, perms: { ban: true, deleteParties: true, message: true, featured: true } };
  }
  const m = u.moderator;
  if (!m) return null;
  return { userId: id, name, owner: false, perms: { ban: m.canBan, deleteParties: m.canDeleteParties, message: m.canMessageAnyone, featured: m.canManageFeatured } };
});

export async function requirePerm(p: Perm): Promise<Staff> {
  const s = await getStaff();
  if (!s || !s.perms[p]) throw new Error("Unauthorized");
  return s;
}

export async function requireOwner(): Promise<Staff> {
  const s = await getStaff();
  if (!s?.owner) throw new Error("Unauthorized");
  return s;
}

/** ¿Es del equipo (dueño o moderador)? Los moderadores no pueden actuar contra otros miembros del equipo. */
export async function isStaffUser(userId: string): Promise<boolean> {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, moderator: { select: { userId: true } } } });
  return !!u && (ADMIN_EMAILS.includes(u.email.toLowerCase()) || !!u.moderator);
}

export async function logModAction(a: { actorId: string; action: string; targetUserId?: string; targetPartyId?: string; targetLabel: string; reason: string }) {
  await prisma.modAction.create({ data: { ...a, targetLabel: a.targetLabel.slice(0, 200), reason: a.reason.slice(0, 1000) } });
}

// ─── Enlace de réplica para el correo de baneo (firmado; caduca a los 30 días) ───
const APPEAL_DAYS = 30;
function sign(payload: string): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET");
  return createHmac("sha256", secret).update(`appeal:${payload}`).digest("base64url");
}
export function appealToken(userId: string, now = Date.now()): string {
  const exp = Math.floor(now / 1000) + APPEAL_DAYS * 86400;
  return `${userId}.${exp}.${sign(`${userId}.${exp}`)}`;
}
export function verifyAppealToken(token: string): string | null {
  const [userId, exp, sig] = token.split(".");
  if (!userId || !exp || !sig || !/^\d+$/.test(exp) || +exp * 1000 < Date.now()) return null;
  const good = Buffer.from(sign(`${userId}.${exp}`));
  const got = Buffer.from(sig);
  return good.length === got.length && timingSafeEqual(good, got) ? userId : null;
}

/** Para páginas del panel: si no tiene permiso, lo manda a Reportes (lo único que ve todo el equipo). */
export async function guardPage(need: "owner" | Perm | Perm[]): Promise<Staff> {
  const s = await getStaff();
  if (!s) redirect("/");
  const ok = s.owner || (need !== "owner" && (Array.isArray(need) ? need : [need]).some((p) => s.perms[p]));
  if (!ok) redirect("/admin/reports");
  return s;
}
