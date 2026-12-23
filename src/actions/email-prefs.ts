"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type EmailPref = "dm" | "parties" | "news";

// Cada usuario elige qué correos recibe. Los de cuenta y moderación no se pueden apagar.
export async function setEmailPrefAction(pref: EmailPref, on: boolean): Promise<{ ok: boolean }> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false };
  const data = pref === "dm" ? { emailDm: on } : pref === "parties" ? { emailParties: on } : { emailOptOut: !on };
  await prisma.user.update({ where: { id: session.user.id }, data });
  return { ok: true };
}
