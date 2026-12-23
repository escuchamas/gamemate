import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Link } from "@/i18n/navigation";
import { Avatar } from "@/components/ui/avatar";
import { NOINDEX } from "@/lib/seo";
import { GAME_LABELS } from "@/lib/constants";
import { officialCover, igdbCover } from "@/lib/catalog";
import { isOfficialHost } from "@/lib/admin";
import { isValidSchedule, nextSession, relativeSession, scheduleLabel } from "@/lib/schedule";
import { ChevronRight, Plus, Users, Heart, X, ArrowRight } from "lucide-react";
import { HeroCarousel, type HeroSlide } from "./hero-carousel";

export const metadata: Metadata = { title: "Inicio", robots: NOINDEX };

const DEMO = "@gamemate-demo.fake";
const DAY = 864e5;
const ART: Record<string, string> = {
  MINECRAFT: "/games/biome-minecraft.webp", PROJECT_ZOMBOID: "/games/PZ.jpg", LEAGUE_OF_LEGENDS: "/games/lol.jpg",
  POKEMON: "/games/pokemon.jpg", WATCH: "/games/ver-juntos.jpg",
};
type Who = { id: string; name: string | null; username: string | null; image: string | null };
const nameOf = (u: Who) => u.name ?? u.username ?? "Jugador";
const label = (g: string, gameLabel?: string | null) => (g === "OTHER" && gameLabel) || GAME_LABELS[g as keyof typeof GAME_LABELS] || g;

export default async function InicioPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  return <InicioView me={session.user.id} />;
}

export async function InicioView({ me }: { me: string }) {
  const who = { id: true, name: true, username: true, image: true } as const;

  const [candidates, myMemberships, friendships, myGames, featured] = await Promise.all([
    prisma.party.findMany({
      where: { status: { in: ["OPEN", "FULL", "IN_GAME"] }, creator: { email: { not: { endsWith: DEMO } } } },
      select: {
        id: true, name: true, game: true, gameLabel: true, maxPlayers: true, weeklyDay: true, weeklyTime: true, updatedAt: true,
        creator: { select: { email: true } }, media: { select: { posterUrl: true, title: true } },
        members: { select: { userId: true, user: { select: who } }, orderBy: { joinedAt: "asc" }, take: 10 },
        _count: { select: { members: true } },
      },
      orderBy: { updatedAt: "desc" }, take: 40,
    }),
    prisma.partyMember.findMany({ where: { userId: me }, select: { partyId: true, party: { select: { game: true, gameLabel: true } } }, orderBy: { joinedAt: "desc" }, take: 40 }),
    prisma.friendship.findMany({
      where: { status: "ACCEPTED", OR: [{ senderId: me }, { receiverId: me }] },
      select: { senderId: true, sender: { select: who }, receiver: { select: who } }, take: 6,
    }),
    prisma.userGame.findMany({ where: { userId: me }, select: { game: { select: { id: true, name: true, coverImageId: true } } }, orderBy: { createdAt: "desc" }, take: 12 }),
    // Hueco reservado: el destacado activo (no terminado) que empieza antes
    prisma.featuredEvent.findFirst({ where: { active: true, OR: [{ endsAt: null }, { endsAt: { gt: new Date() } }] }, orderBy: { startsAt: "asc" } }),
  ]);

  // ─── Destacados: evento oficial → tus parties con horario → tus parties → las más llenas
  const now = new Date();
  const ranked = candidates.map((p) => {
    const mine = p.members.some((m) => m.userId === me);
    const weekly = isValidSchedule(p.weeklyDay, p.weeklyTime);
    const official = weekly && isOfficialHost(p.creator.email);
    const next = weekly ? nextSession(p.weeklyDay!, p.weeklyTime!, now) : null;
    const tier = official ? 0 : mine && weekly ? 1 : mine ? 2 : 3;
    const soon = next ? next.start.getTime() : Infinity;
    // Las que tienen horario van antes: así los dos huecos llevan temporizador
    return { p, mine, weekly, official, next, tier: tier + (weekly ? 0 : 0.5), soon, fill: p._count.members / p.maxPlayers };
  }).sort((a, b) => a.tier - b.tier || a.soon - b.soon || b.fill - a.fill).slice(0, 2);

  const reserved: HeroSlide = featured ? {
    id: `f-${featured.id}`, kicker: featured.kicker, title: featured.title, subtitle: featured.subtitle,
    when: null, live: featured.startsAt <= now, game: featured.title, art: featured.imageUrl ?? ART.MINECRAFT,
    members: [], filled: 0, max: 0, cta: featured.ctaLabel, href: featured.href, countdownTo: featured.startsAt.toISOString(), featured: true,
  } : {
    id: "f-soon", kicker: "Concurso de mundos", title: "Próximamente", subtitle: "Un mundo por grupo, un año para construir. Si llegamos a 15 grupos hay premio.",
    when: null, live: false, game: "Concurso de mundos", art: ART.MINECRAFT, members: [], filled: 0, max: 0, cta: "Ver parties", href: "/parties", featured: true,
  };
  const partySlides: HeroSlide[] = ranked.map(({ p, mine, weekly, official, next }) => ({
    id: p.id,
    kicker: official ? "Evento oficial" : mine ? "Vuelve a tu party" : "Party destacada",
    title: p.name,
    when: weekly ? `${scheduleLabel(p.weeklyDay!, p.weeklyTime!)} · ${relativeSession(p.weeklyDay!, p.weeklyTime!, now)}` : null,
    live: !!next?.live,
    game: p.media?.title ?? label(p.game, p.gameLabel),
    art: p.media?.posterUrl ?? ART[p.game] ?? null,
    members: p.members.map((m) => ({ id: m.user.id, name: nameOf(m.user), image: m.user.image })),
    filled: p._count.members, max: p.maxPlayers,
    cta: mine ? "Entrar a la sala" : "Unirme",
    href: `/parties/${p.id}`,
    countdownTo: next && !next.live ? next.start.toISOString() : null,
  }));
  const slides = [reserved, ...partySlides];

  // ─── Jugaste con: gente de tus parties, la más reciente primero
  const partyIds = myMemberships.map((m) => m.partyId);
  const coMembers = partyIds.length ? await prisma.partyMember.findMany({
    where: { partyId: { in: partyIds }, userId: { not: me }, user: { email: { not: { endsWith: DEMO } } } },
    select: { user: { select: { ...who, lastSeenAt: true } }, party: { select: { game: true, gameLabel: true } } },
    orderBy: { joinedAt: "desc" }, take: 60,
  }) : [];
  const seen = new Set<string>();
  const played = coMembers.filter((m) => !seen.has(m.user.id) && !!seen.add(m.user.id)).slice(0, 6);
  const friends = friendships.map((f) => (f.senderId === me ? f.receiver : f.sender));

  // ─── Juegos fanmade aprobados (portal de la comunidad)
  const fanGames = await prisma.fanGame.findMany({ where: { status: "APPROVED" }, orderBy: { approvedAt: "desc" }, take: 8, select: { slug: true, title: true, tagline: true, coverUrl: true } });

  // ─── Juegos recientes: los de tus parties y los de tu perfil (IGDB)
  const gseen = new Set<string>();
  const partyGames = myMemberships.filter((m) => m.party.game !== "OTHER" && !gseen.has(m.party.game) && !!gseen.add(m.party.game))
    .map((m) => { const oc = officialCover(m.party.game); return { key: m.party.game, name: label(m.party.game), img: oc ?? ART[m.party.game] ?? null, href: `/parties?game=${m.party.game}`, wide: !oc }; });
  const profileGames = myGames.map((g) => ({ key: g.game.id, name: g.game.name, img: igdbCover(g.game.coverImageId), href: "/profile#mis-juegos", wide: false }));
  const games = [...partyGames, ...profileGames].slice(0, 12);
  const nowMs = now.getTime();
  // Para la franja de Descubrir: parties abiertas en las que aún no estás, con sus portadas
  const forYou = candidates.filter((p) => !p.members.some((m) => m.userId === me));
  const deckArt = [...new Set(forYou.map((p) => p.media?.posterUrl ?? ART[p.game]).filter(Boolean))].slice(0, 3) as string[];

  return (
    <div className="flex flex-col gap-8">
      {slides.length ? <HeroCarousel slides={slides} /> : (
        <section className="hero hero--empty">
          <div className="hero-body">
            <p className="hero-kicker">Esta semana</p>
            <h2 className="hero-title">Aún no hay eventos</h2>
            <p className="text-sm text-white/80 mt-2">Monta la primera party y sal aquí arriba.</p>
            <div className="mt-5"><Link href="/parties/new" className="hero-cta">Crear party</Link></div>
          </div>
        </section>
      )}

      {/* Franja para abrir Descubrir */}
      <Link href="/descubrir" className="disc-strip" aria-label="Descubrir parties deslizando">
        <span className="disc-strip-fan" aria-hidden>
          {[0, 1, 2].map((n) => (
            <span key={n} className="disc-strip-card">{deckArt[n] ? <img src={deckArt[n]} alt="" /> : null}</span>
          ))}
        </span>
        <span className="disc-strip-text min-w-0 flex-1">
          <span className="block text-base sm:text-lg font-extrabold text-white leading-tight">Descubre parties<span className="hidden sm:inline"> deslizando</span></span>
          <span className="block text-xs sm:text-sm text-white/75 truncate">
            {forYou.length > 0 ? `${forYou.length} ${forYou.length === 1 ? "party te espera" : "parties te esperan"} · derecha para apuntarte` : "Derecha para apuntarte, izquierda para pasar"}
          </span>
        </span>
        <span className="disc-strip-btns" aria-hidden>
          <span className="disc-strip-x"><X className="w-4 h-4" /></span>
          <span className="disc-strip-heart"><Heart className="w-4 h-4" /></span>
        </span>
        <ArrowRight className="disc-strip-arrow" aria-hidden />
      </Link>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section aria-labelledby="ini-played">
          <h2 id="ini-played" className="ini-h2">Jugaste con</h2>
          {played.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">Cuando juegues tu primera party, aquí verás a tus compañeros para repetir.</p>
          ) : (
            <ul className="grid sm:grid-cols-2 gap-2">
              {played.map(({ user, party }) => {
                const today = !!user.lastSeenAt && nowMs - user.lastSeenAt.getTime() < DAY;
                return (
                  <li key={user.id}>
                    <Link href={`/players/${user.id}`} className="ini-player">
                      <span className="relative flex-shrink-0"><Avatar image={user.image} name={nameOf(user)} size="md" />{today && <span className="side-dot" aria-label="Activo hoy" />}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-white">{nameOf(user)}</span>
                        <span className="block truncate text-xs text-[var(--muted-foreground)]">{label(party.game, party.gameLabel)}</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-[var(--muted-foreground)]" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="ini-team" aria-labelledby="ini-team">
          <h2 id="ini-team" className="text-lg font-bold text-white">Crea tu equipo</h2>
          <p className="text-xs text-[var(--muted-foreground)] mt-0.5">Amigos ({friends.length})</p>
          <div className="flex gap-2 my-4 min-h-10">
            {friends.length ? friends.slice(0, 5).map((f) => <Avatar key={f.id} image={f.image} name={nameOf(f)} size="md" className="ring-2 ring-[#ec4899]/60" />)
              : <span className="ini-team-empty"><Users className="w-4 h-4" aria-hidden /> Añade amigos desde sus perfiles</span>}
          </div>
          <Link href="/parties/new" className="hero-cta"><Plus className="w-4 h-4" aria-hidden /> Empezar</Link>
        </section>
      </div>

      <section aria-labelledby="ini-games">
        <div className="flex items-baseline justify-between mb-3">
          <h2 id="ini-games" className="ini-h2 !mb-0">Juegos recientes</h2>
          <Link href="/profile#mis-juegos" className="text-sm text-[var(--muted-foreground)] hover:text-white inline-flex items-center gap-1">Editar <ChevronRight className="w-4 h-4" aria-hidden /></Link>
        </div>
        {games.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">Añade tus juegos en el perfil y aparecerán aquí.</p>
        ) : (
          <ul className="ini-games">
            {games.map((g) => (
              <li key={g.key}>
                <Link href={g.href} className="ini-game" title={g.name}>
                  {g.img ? <img src={g.img} alt="" loading="lazy" /> : <span className="ini-game-ph" aria-hidden />}
                  <span className="ini-game-name">{g.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {fanGames.length > 0 && (
        <section aria-labelledby="ini-fan">
          <div className="flex items-baseline justify-between mb-3">
            <h2 id="ini-fan" className="ini-h2 !mb-0">Juegos de la comunidad</h2>
            <Link href="/juegos-fanmade" className="text-sm text-[var(--muted-foreground)] hover:text-white inline-flex items-center gap-1">Ver todos <ChevronRight className="w-4 h-4" aria-hidden /></Link>
          </div>
          <ul className="ini-games">
            {fanGames.map((g) => (
              <li key={g.slug}>
                <Link href={`/juegos-fanmade/${g.slug}`} className="ini-game ini-game--wide" title={g.tagline}>
                  <img src={g.coverUrl} alt="" loading="lazy" />
                  <span className="ini-game-name">{g.title}</span>
                </Link>
              </li>
            ))}
            <li>
              <Link href="/publicar-juego" className="ini-game ini-game--wide ini-game--add">
                <span>¿Haces juegos?<br /><strong>Publica el tuyo gratis</strong></span>
              </Link>
            </li>
          </ul>
        </section>
      )}
    </div>
  );
}
