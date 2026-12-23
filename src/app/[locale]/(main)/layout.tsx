import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { OnboardingModal } from "@/components/onboarding/onboarding-modal";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { BottomNav } from "@/components/layout/bottom-nav";
import { SideLeft } from "@/components/layout/side/side-left";
import { SideRight } from "@/components/layout/side/side-right";
import { Suspense } from "react";
import { getMe, getNavCounts } from "@/lib/nav-data";

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  let showOnboarding = false;
  let counts: { friends: number; notifications: number } | null = null;

  if (session?.user?.id) {
    const [user, gamerProfile, navCounts] = await Promise.all([
      getMe(session.user.id),
      prisma.gamerProfile.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      }),
      getNavCounts(session.user.id),
    ]);
    // Última visita (como mucho una escritura cada 12 h): decide si seguir enviando emails
    if (user && (!user.lastSeenAt || Date.now() - user.lastSeenAt.getTime() > 12 * 60 * 60 * 1000)) {
      await prisma.user.update({ where: { id: session.user.id }, data: { lastSeenAt: new Date() } }).catch(() => {});
    }
    if (!user?.emailVerified) redirect("/verify-email");
    if (user?.needsOnboarding) redirect("/setup");
    showOnboarding = !gamerProfile;
    counts = navCounts;
  }

  return (
    <>
      <Navbar />
      {showOnboarding && <OnboardingModal />}
      {counts && session?.user?.id ? (
        // PC ancho: juegos a la izquierda, contenido en medio, salas/chats/amigos a la derecha
        <div className="app-shell flex-1 w-full mx-auto px-4 py-8">
          <aside className="side side--left" aria-label="Navegación lateral"><Suspense fallback={null}><SideLeft /></Suspense></aside>
          <main className="min-w-0">{children}</main>
          <aside className="side side--right" aria-label="Tus salas, chats y amigos"><Suspense fallback={null}><SideRight userId={session.user.id} friendRequests={counts.friends} /></Suspense></aside>
        </div>
      ) : (
        <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-8">
          {children}
        </main>
      )}
      <div className={counts ? "has-bnav" : undefined}>
        <Footer />
      </div>
      {counts && <BottomNav friendRequests={counts.friends} notifications={counts.notifications} />}
    </>
  );
}
