"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireAdmin, isAdmin } from "@/lib/admin";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  FAN_KINDS, FAN_GENRES, FAN_DEV_STATUS, FAN_PLATFORMS, FAN_LANGUAGES, FAN_LOOKING_FOR,
  LINK_RULES, checkLink, isKey, isOurImage, slugify, spanishDate, youtubeId,
} from "@/lib/fangames";

type ActionResult = { error?: string; success?: string };

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const pick = <T extends object>(fd: FormData, k: string, obj: T) => [...new Set(fd.getAll(k).map(String))].filter((v) => isKey(obj, v));

const MAX_PENDING = 3;
const MAX_TOTAL = 10;

export async function createFanGameAction(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { error: "Debes iniciar sesión" };

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { emailVerified: true, banned: true } });
  if (!user || user.banned) return { error: "Tu cuenta no puede publicar juegos" };
  if (!user.emailVerified) return { error: "Verifica tu email antes de publicar un juego" };

  const [pending, total] = await Promise.all([
    prisma.fanGame.count({ where: { creatorId: userId, status: "PENDING" } }),
    prisma.fanGame.count({ where: { creatorId: userId } }),
  ]);
  if (pending >= MAX_PENDING) return { error: `Ya tienes ${MAX_PENDING} juegos esperando revisión. Espera a que los revisemos.` };
  if (total >= MAX_TOTAL) return { error: `Has llegado al máximo de ${MAX_TOTAL} juegos publicados` };

  const title = str(fd, "title");
  const tagline = str(fd, "tagline");
  const description = str(fd, "description").replace(/\r\n/g, "\n");
  const kind = str(fd, "kind");
  const genre = str(fd, "genre");
  const devStatus = str(fd, "devStatus");
  const basedOn = str(fd, "basedOn").slice(0, 60) || null;
  const engine = str(fd, "engine").slice(0, 40) || null;
  const platforms = pick(fd, "platforms", FAN_PLATFORMS);
  const languages = pick(fd, "languages", FAN_LANGUAGES);
  const lookingFor = pick(fd, "lookingFor", FAN_LOOKING_FOR);
  const multiplayer = fd.get("multiplayer") === "true";
  const coverUrl = str(fd, "coverUrl");
  const screenshots = fd.getAll("screenshots").map(String).filter(isOurImage).slice(0, 5);
  const trailerRaw = str(fd, "trailerUrl");

  if (fd.get("rights") !== "true") return { error: "Confirma que el juego es tuyo y que es gratuito o tienes derecho a distribuirlo" };
  if (title.length < 2 || title.length > 80) return { error: "El nombre debe tener entre 2 y 80 caracteres" };
  if (tagline.length < 10 || tagline.length > 140) return { error: "La frase corta debe tener entre 10 y 140 caracteres" };
  if (description.length < 150) return { error: "Cuenta un poco más en la descripción (mínimo 150 caracteres): de qué va, cómo se juega, qué lo hace especial" };
  if (description.length > 5000) return { error: "La descripción no puede pasar de 5000 caracteres" };
  if (!isKey(FAN_KINDS, kind)) return { error: "Elige si es un fangame o un juego indie" };
  if (kind === "FANGAME" && !basedOn) return { error: "Indica en qué saga se inspira tu fangame" };
  if (!isKey(FAN_GENRES, genre)) return { error: "Elige un género" };
  if (!isKey(FAN_DEV_STATUS, devStatus)) return { error: "Elige el estado del juego" };
  if (platforms.length === 0) return { error: "Elige al menos una plataforma" };
  if (languages.length === 0) return { error: "Elige al menos un idioma" };
  if (!isOurImage(coverUrl)) return { error: "Sube una portada" };

  let trailerYoutubeId: string | null = null;
  if (trailerRaw) {
    trailerYoutubeId = youtubeId(trailerRaw);
    if (!trailerYoutubeId) return { error: "El tráiler tiene que ser un enlace de YouTube" };
  }

  const links: Partial<Record<keyof typeof LINK_RULES, string>> = {};
  for (const field of Object.keys(LINK_RULES) as (keyof typeof LINK_RULES)[]) {
    const r = checkLink(field, str(fd, field));
    if (r.error) return { error: r.error };
    if (r.url) links[field] = r.url;
  }
  if (!links.itchUrl && !links.gamejoltUrl && !links.steamUrl && !links.websiteUrl) {
    return { error: "Añade al menos un enlace donde se pueda jugar o descargar (itch.io, Game Jolt, Steam o tu web)" };
  }

  // Slug legible y único: «mi-juego», «mi-juego-2»…
  const base = slugify(title);
  const taken = new Set((await prisma.fanGame.findMany({ where: { slug: { startsWith: base } }, select: { slug: true } })).map((g) => g.slug));
  let slug = base;
  for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;

  await prisma.fanGame.create({
    data: {
      slug, title, tagline, description, kind, genre, devStatus, basedOn: kind === "FANGAME" ? basedOn : null, engine,
      platforms, languages, lookingFor, multiplayer, coverUrl, screenshots, trailerYoutubeId, ...links, creatorId: userId,
    },
  });

  redirect(`/juegos-fanmade/${slug}?enviado=1`);
}

export async function voteFanGameAction(gameId: string): Promise<ActionResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { error: "Inicia sesión para votar" };

  const game = await prisma.fanGame.findUnique({ where: { id: gameId }, select: { status: true, slug: true, creatorId: true } });
  if (!game || game.status !== "APPROVED") return { error: "Este juego no se puede votar" };
  if (game.creatorId === userId) return { error: "No puedes votar tu propio juego" };

  const date = spanishDate();
  try {
    await prisma.$transaction([
      prisma.fanGameVote.create({ data: { gameId, userId, date } }),
      prisma.fanGame.update({ where: { id: gameId }, data: { totalVotes: { increment: 1 } } }),
    ]);
  } catch {
    return { error: "Ya has votado hoy por este juego. Vuelve mañana" };
  }
  revalidatePath(`/juegos-fanmade/${game.slug}`);
  revalidatePath("/juegos-fanmade");
  return { success: "¡Voto registrado!" };
}

export async function moderateFanGameAction(gameId: string, decision: "APPROVED" | "REJECTED", note?: string): Promise<void> {
  await requireAdmin();
  const game = await prisma.fanGame.update({
    where: { id: gameId },
    data: {
      status: decision,
      reviewNote: note?.slice(0, 500) || null,
      approvedAt: decision === "APPROVED" ? new Date() : null,
    },
    select: { slug: true, creatorId: true, title: true },
  });
  await prisma.notification.create({
    data: {
      userId: game.creatorId,
      type: "SYSTEM",
      title: decision === "APPROVED" ? "Tu juego ya está publicado" : "Tu juego no se ha publicado",
      body: decision === "APPROVED"
        ? `«${game.title}» ya aparece en Juegos fanmade.`
        : `«${game.title}» no se ha aprobado${note ? `: ${note.slice(0, 200)}` : "."}`,
      link: `/juegos-fanmade/${game.slug}`,
    },
  }).catch(() => {});
  revalidatePath("/juegos-fanmade");
  revalidatePath(`/juegos-fanmade/${game.slug}`);
  revalidatePath("/admin/juegos");
}

export async function deleteFanGameAction(gameId: string): Promise<void> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) throw new Error("Unauthorized");
  const game = await prisma.fanGame.findUnique({ where: { id: gameId }, select: { creatorId: true } });
  if (!game) return;
  if (game.creatorId !== userId && !(await isAdmin())) throw new Error("Unauthorized");
  await prisma.fanGame.delete({ where: { id: gameId } });
  revalidatePath("/juegos-fanmade");
  revalidatePath("/admin/juegos");
  redirect("/juegos-fanmade");
}
