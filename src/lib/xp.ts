import { prisma } from "@/lib/prisma";

// Experiencia calculada a partir de lo que ya hay en la base de datos (sin tablas nuevas).
// Regla principal: la experiencia llega cuando el líder cierra la party y se da por completada.
// No cuenta: parties cerradas por moderación, parties de una sola persona ni las que duraron menos de
// MIN_MINUTES desde que entraste, y como mucho una party con experiencia al día (anti-farmeo).

const DEMO = "@gamemate-demo.fake";
export const XP_RULES = {
  played: 50, // party completada: el líder la cierra y confirma que se jugó al menos la mitad del grupo
  hostedFull: 30, // extra si eras el anfitrión, se llenó y la completasteis
  official: 40, // extra por cada sesión de evento a la que el dueño confirma que asististe
  perStar: 5, // cada estrella de las valoraciones buenas (3★ o más); las malas no restan, pero tampoco suman
  badge: 100, // badge verificado por la comunidad
  achievement: 50, // logro desbloqueado
} as const;
export const MIN_MINUTES = 15;
export const VERIFY_DAYS = 7; // días para confirmar una party cerrada

// XP total necesaria para llegar a cada nivel (índice = nivel - 1); a partir del 10, +800 por nivel
const TABLE = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200];
export function xpForLevel(level: number): number {
  return level <= TABLE.length ? TABLE[level - 1] : TABLE[TABLE.length - 1] + (level - TABLE.length) * 800;
}
export function levelFromXp(xp: number): number {
  let l = 1;
  while (xpForLevel(l + 1) <= xp) l++;
  return l;
}
export function tierName(level: number): string {
  return level >= 10 ? "Leyenda" : level >= 7 ? "Élite" : level >= 5 ? "Veterano" : level >= 3 ? "Aventurero" : "Novato";
}

export type AchievementId = "FIRST_PARTY" | "HOST" | "GOOD_MATE" | "THURSDAY" | "FOUNDER" | "GUARDIAN";
export const ACHIEVEMENTS: { id: AchievementId; name: string; desc: string }[] = [
  { id: "FIRST_PARTY", name: "Primera party", desc: "Juega tu primera party con alguien" },
  { id: "HOST", name: "Anfitrión", desc: "Llena 5 parties creadas por ti" },
  { id: "GOOD_MATE", name: "Buen compañero", desc: "10 valoraciones con media de 4,5 o más" },
  { id: "THURSDAY", name: "Del jueves", desc: "Únete a un evento oficial de GameMate" },
  { id: "FOUNDER", name: "Fundador", desc: "Uno de los 100 primeros jugadores" },
  { id: "GUARDIAN", name: "Guardián", desc: "El elegido de tu grupo en el concurso de mundos" },
];

export type XpInfo = {
  xp: number; level: number; tier: string;
  levelStart: number; nextLevel: number; pct: number;
  stats: { played: number; hostedFull: number; official: number; ratings: number; avgRating: number; goodStars: number; badges: number };
  achievements: AchievementId[];
};

export async function getXp(ids: string[]): Promise<Map<string, XpInfo>> {
  const out = new Map<string, XpInfo>();
  const uniq = [...new Set(ids)].filter(Boolean);
  if (!uniq.length) return out;

  const [memberships, ratings, goodRatings, badges, founders, attendance] = await Promise.all([
    prisma.partyMember.findMany({
      where: { userId: { in: uniq } },
      select: { userId: true, joinedAt: true, verifiedAt: true, party: { select: { id: true, creatorId: true, maxPlayers: true, status: true, closedAt: true, closedByStaff: true, members: { select: { verifiedAt: true } } } } },
    }),
    prisma.rating.groupBy({ by: ["ratedId"], where: { ratedId: { in: uniq } }, _count: { _all: true }, _sum: { overallRating: true } }),
    prisma.rating.groupBy({ by: ["ratedId"], where: { ratedId: { in: uniq }, overallRating: { gte: 3 } }, _sum: { overallRating: true } }),
    prisma.userBadge.groupBy({ by: ["userId"], where: { userId: { in: uniq } }, _count: { _all: true } }),
    prisma.user.findMany({ where: { email: { not: { endsWith: DEMO } } }, orderBy: { createdAt: "asc" }, take: 100, select: { id: true } }),
    // Parties semanales: no se cierran; cuenta cada sesión en la que el dueño marcó que estuviste
    prisma.eventAttendance.groupBy({ by: ["userId"], where: { userId: { in: uniq } }, _count: { _all: true } }),
  ]);
  const attBy = new Map(attendance.map((a) => [a.userId, a._count._all]));
  const founderSet = new Set(founders.map((f) => f.id));
  const rBy = new Map(ratings.map((r) => [r.ratedId, { n: r._count._all, sum: r._sum.overallRating ?? 0 }]));
  const bBy = new Map(badges.map((b) => [b.userId, b._count._all]));
  const goodBy = new Map(goodRatings.map((r) => [r.ratedId, r._sum.overallRating ?? 0]));

  for (const id of uniq) {
    const mine = memberships.filter((m) => m.userId === id);
    const completed = mine.filter((m) => completedFor(m.party, m));
    const counted = oneXpPerDay(completed.map((m) => m.party));
    const done = completed.filter((m) => counted.has(m.party.id));
    const official = attBy.get(id) ?? 0;
    const played = done.length + official;
    const hostedFull = done.filter((m) => m.party.creatorId === id && m.party.members.length >= m.party.maxPlayers).length;
    const r = rBy.get(id) ?? { n: 0, sum: 0 };
    const nBadges = bBy.get(id) ?? 0;
    const avg = r.n ? r.sum / r.n : 0;

    const achievements: AchievementId[] = [];
    if (played >= 1) achievements.push("FIRST_PARTY");
    if (hostedFull >= 5) achievements.push("HOST");
    if (r.n >= 10 && avg >= 4.5) achievements.push("GOOD_MATE");
    if (official >= 1) achievements.push("THURSDAY");
    if (founderSet.has(id)) achievements.push("FOUNDER");

    const xp = played * XP_RULES.played + hostedFull * XP_RULES.hostedFull + official * XP_RULES.official
      + (goodBy.get(id) ?? 0) * XP_RULES.perStar + nBadges * XP_RULES.badge + achievements.length * XP_RULES.achievement;
    const level = levelFromXp(xp);
    const levelStart = xpForLevel(level), nextLevel = xpForLevel(level + 1);
    out.set(id, {
      xp, level, tier: tierName(level), levelStart, nextLevel,
      pct: Math.min(100, Math.round(((xp - levelStart) / (nextLevel - levelStart)) * 100)),
      stats: { played, hostedFull, official, ratings: r.n, avgRating: avg, goodStars: goodBy.get(id) ?? 0, badges: nBadges },
      achievements,
    });
  }
  return out;
}

export async function getXpFor(id: string): Promise<XpInfo> {
  return (await getXp([id])).get(id)!;
}

export type VerifiableParty = { status: string; closedAt: Date | null; closedByStaff: boolean; members: { verifiedAt: Date | null }[] };

/** Cuántos confirmaron y cuántos hacen falta (la mitad o más del grupo) */
export function verificationOf(party: VerifiableParty) {
  const total = party.members.length;
  const verified = party.members.filter((m) => m.verifiedAt).length;
  const needed = Math.ceil(total / 2);
  return { total, verified, needed, reached: total >= 2 && verified >= needed };
}

/**
 * ¿Esta party da experiencia a este jugador? Regla de Fernando: el líder la cierra, confirma que se jugó
 * al menos la mitad del grupo, y SOLO reciben experiencia quienes confirmaron. Además ≥2 personas y
 * ≥15 min dentro; nunca si la cerró moderación. Las cerradas antes de existir closedAt cuentan como antes.
 */
export function completedFor(party: VerifiableParty, me: { joinedAt: Date; verifiedAt: Date | null }): boolean {
  if (party.status !== "CLOSED" || party.closedByStaff || party.members.length < 2) return false;
  if (!party.closedAt) return true;
  if (party.closedAt.getTime() - me.joinedAt.getTime() < MIN_MINUTES * 60_000) return false;
  return !!me.verifiedAt && verificationOf(party).reached;
}

const madridDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" });

/**
 * Anti-farmeo: como mucho UNA party con experiencia al día por jugador (hora de España).
 * Recibe las parties ya completadas para ese jugador y devuelve los ids que sí dan experiencia:
 * la primera que se cerró cada día. Las antiguas sin closedAt cuentan cada una.
 */
export function oneXpPerDay<T extends { id: string; closedAt: Date | null }>(done: T[]): Set<string> {
  const byDay = new Map<string, T>();
  const out = new Set<string>();
  for (const p of done) {
    if (!p.closedAt) { out.add(p.id); continue; }
    const k = madridDay(p.closedAt);
    const cur = byDay.get(k);
    if (!cur || p.closedAt < cur.closedAt!) byDay.set(k, p);
  }
  for (const p of byDay.values()) out.add(p.id);
  return out;
}
