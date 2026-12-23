import { cache } from "react";
import { prisma } from "@/lib/prisma";

// Datos que piden a la vez el layout, la barra superior y la inferior en cada página.
// cache(): una sola consulta por petición aunque varios componentes los pidan.
export const getMe = cache((userId: string) =>
  prisma.user.findUnique({ where: { id: userId }, select: { emailVerified: true, needsOnboarding: true, lastSeenAt: true, image: true } })
);

export const getNavCounts = cache(async (userId: string) => {
  const [friends, notifications] = await Promise.all([
    prisma.friendship.count({ where: { receiverId: userId, status: "PENDING" } }),
    prisma.notification.count({ where: { userId, read: false } }),
  ]);
  return { friends, notifications };
});
