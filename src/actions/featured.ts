"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePerm } from "@/lib/staff";
import { isOurImage } from "@/lib/fangames";
import { fromMadrid } from "@/lib/schedule";

export type FeaturedResult = { error?: string; success?: string };

// «2026-12-31T22:00» escrito en hora de España → instante UTC
function parseMadrid(v: FormDataEntryValue | null): Date | null {
  const m = typeof v === "string" ? v.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/) : null;
  return m ? fromMadrid(+m[1], +m[2], +m[3], +m[4], +m[5]) : null;
}
const text = (v: FormDataEntryValue | null, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function validHref(h: string): boolean {
  return (/^\/[a-z0-9\-/?=&_.]*$/i.test(h) && !h.startsWith("//")) || /^https:\/\/[^\s"'<>]+$/.test(h);
}

export async function saveFeaturedAction(_: FeaturedResult, fd: FormData): Promise<FeaturedResult> {
  await requirePerm("featured");
  const id = text(fd.get("id"), 40);
  const kicker = text(fd.get("kicker"), 40);
  const title = text(fd.get("title"), 100);
  const subtitle = text(fd.get("subtitle"), 200) || null;
  const ctaLabel = text(fd.get("ctaLabel"), 30) || "Más info";
  const href = text(fd.get("href"), 300);
  const startsAt = parseMadrid(fd.get("startsAt"));
  const endsAt = fd.get("endsAt") ? parseMadrid(fd.get("endsAt")) : null;
  const img = fd.get("image");
  const imageUrl = isOurImage(img) ? img : null;

  if (!kicker || !title) return { error: "Pon un rótulo y un título." };
  if (!startsAt) return { error: "Falta la fecha de inicio." };
  if (endsAt && endsAt <= startsAt) return { error: "El final tiene que ser después del inicio." };
  if (!validHref(href)) return { error: "El enlace debe ser una ruta de la web (/parties/…) o una dirección https." };

  const data = { kicker, title, subtitle, ctaLabel, href, startsAt, endsAt, ...(imageUrl ? { imageUrl } : {}) };
  if (id) await prisma.featuredEvent.update({ where: { id }, data });
  else await prisma.featuredEvent.create({ data });
  revalidatePath("/admin/destacados");
  revalidatePath("/inicio");
  return { success: id ? "Guardado." : "Creado. Ya ocupa el hueco reservado de Inicio." };
}

export async function toggleFeaturedAction(id: string): Promise<void> {
  await requirePerm("featured");
  const e = await prisma.featuredEvent.findUnique({ where: { id }, select: { active: true } });
  if (!e) return;
  await prisma.featuredEvent.update({ where: { id }, data: { active: !e.active } });
  revalidatePath("/admin/destacados");
  revalidatePath("/inicio");
}

export async function deleteFeaturedAction(id: string): Promise<void> {
  await requirePerm("featured");
  await prisma.featuredEvent.delete({ where: { id } }).catch(() => {});
  revalidatePath("/admin/destacados");
  revalidatePath("/inicio");
}
