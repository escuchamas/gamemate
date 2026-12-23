"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getGame } from "@/lib/igdb";
import { MAX_USER_GAMES, VOICE_PREFS, GOALS } from "@/lib/catalog";

type Result = { error?: string; success?: string };

export async function addUserGameAction(igdbId: number): Promise<Result> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { error: "Inicia sesión" };
  if (!Number.isInteger(igdbId) || igdbId <= 0) return { error: "Juego no válido" };

  const count = await prisma.userGame.count({ where: { userId } });
  if (count >= MAX_USER_GAMES) return { error: `Puedes tener hasta ${MAX_USER_GAMES} juegos en tu perfil` };

  // Los datos se piden a IGDB desde el servidor: no se confía en lo que mande el navegador
  let game = await prisma.catalogGame.findUnique({ where: { igdbId }, select: { id: true, syncedAt: true } });
  if (!game || Date.now() - game.syncedAt.getTime() > 30 * 86400_000) {
    const g = await getGame(igdbId).catch(() => null);
    if (!g) return game ? addLink(userId, game.id) : { error: "No encontramos ese juego" };
    game = await prisma.catalogGame.upsert({
      where: { igdbId },
      create: { igdbId, name: g.name, coverImageId: g.coverImageId, year: g.year, genres: g.genres },
      update: { name: g.name, coverImageId: g.coverImageId, year: g.year, genres: g.genres, syncedAt: new Date() },
      select: { id: true, syncedAt: true },
    });
  }
  return addLink(userId, game.id);
}

async function addLink(userId: string, gameId: string): Promise<Result> {
  await prisma.userGame.upsert({ where: { userId_gameId: { userId, gameId } }, create: { userId, gameId }, update: {} });
  revalidatePath("/profile");
  return { success: "Añadido" };
}

export async function removeUserGameAction(gameId: string): Promise<Result> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { error: "Inicia sesión" };
  await prisma.userGame.deleteMany({ where: { userId, gameId } });
  revalidatePath("/profile");
  return { success: "Quitado" };
}

export async function savePreferencesAction(prefs: { voicePref?: string; goal?: string; overallLevel?: number }): Promise<Result> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { error: "Inicia sesión" };
  const data: { voicePref?: string; goal?: string; overallLevel?: number } = {};
  if (prefs.voicePref !== undefined) {
    if (!Object.hasOwn(VOICE_PREFS, prefs.voicePref)) return { error: "Opción no válida" };
    data.voicePref = prefs.voicePref;
  }
  if (prefs.goal !== undefined) {
    if (!Object.hasOwn(GOALS, prefs.goal)) return { error: "Opción no válida" };
    data.goal = prefs.goal;
  }
  if (prefs.overallLevel !== undefined) {
    if (!Number.isInteger(prefs.overallLevel) || prefs.overallLevel < 1 || prefs.overallLevel > 4) return { error: "Nivel no válido" };
    data.overallLevel = prefs.overallLevel;
  }
  await prisma.gamerProfile.upsert({ where: { userId }, create: { userId, ...data }, update: data });
  revalidatePath("/profile");
  return { success: "Guardado" };
}
