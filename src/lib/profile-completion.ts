import { prisma } from "@/lib/prisma";
import type { CompletionStep } from "@/components/profile/profile-completion";

// Pasos de «Completa tu perfil»: mismos en el perfil y en la página de parties
export async function getCompletionSteps(userId: string): Promise<CompletionStep[]> {
  const u = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      emailVerified: true, image: true,
      gamerProfile: { select: { voicePref: true, goal: true, overallLevel: true } },
      _count: { select: { userGames: true } },
    },
  });
  if (!u) return [];
  const gp = u.gamerProfile;
  return [
    { label: "Verifica tu email", done: !!u.emailVerified, href: "/verify-email" },
    { label: "Añade una foto", done: !!u.image, href: "/profile#perfil" },
    { label: "Elige tus juegos", done: u._count.userGames > 0, href: "/profile#mis-juegos" },
    { label: "Di cómo juegas", done: !!(gp?.voicePref && gp?.goal && gp?.overallLevel), href: "/profile#como-juegas" },
  ];
}
