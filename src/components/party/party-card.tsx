import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import Image from "next/image";
import {
  GAME_LABELS,
  SKILL_LABELS,
  PARTY_STATUS_LABELS,
  LANGUAGE_FLAG,
  MINECRAFT_VERSION_LABELS,
  LOL_ROLE_LABELS,
  LOL_RANK_LABELS, POKEMON_MODE_LABELS } from "@/lib/constants";
import { formatRelativeTime } from "@/lib/utils";
import type { Game, SkillLevel, PartyStatus } from "@/generated/prisma/client";
import { GameIcon } from "@/components/game-icon";
import { officialCover } from "@/lib/catalog";
import { CalendarClock, BadgeCheck } from "lucide-react";
import { isValidSchedule, relativeSession, WEEKDAYS } from "@/lib/schedule";

const GAME_COVERS: Partial<Record<Game, string>> = {
  MINECRAFT: "/games/biome-minecraft.webp",
  LEAGUE_OF_LEGENDS: "/games/lol.jpg",
  PROJECT_ZOMBOID: "/games/PZ.jpg",
};

interface PartyCardProps {
  id: string;
  name: string;
  description: string | null;
  game: Game;
  skillLevel: SkillLevel;
  status: PartyStatus;
  memberCount: number;
  maxPlayers: number;
  language: string;
  minecraftVersion?: string | null;
  lolRoles?: string[];
  lolRankMin?: string | null;
  lolRankMax?: string | null;
  modded: boolean;
  gameLabel?: string | null;
  pokemonGame?: string | null;
  pokemonMode?: string | null;
  media?: { title: string; posterUrl: string | null } | null;
  creatorName: string | null;
  weeklyDay?: number | null;
  weeklyTime?: string | null;
  official?: boolean;
  creatorImage?: string | null;
  createdAt: Date;
}

const statusVariant: Record<PartyStatus, "success" | "warning" | "danger" | "default"> = {
  OPEN: "success",
  FULL: "warning",
  IN_GAME: "accent" as any,
  CLOSED: "danger",
};

export function PartyCard({
  id,
  name,
  description,
  game,
  skillLevel,
  status,
  memberCount,
  maxPlayers,
  language,
  minecraftVersion,
  lolRoles,
  lolRankMin,
  lolRankMax,
  modded,
  gameLabel,
  pokemonGame,
  pokemonMode,
  media,
  creatorName,
  weeklyDay,
  weeklyTime,
  official,
  creatorImage,
  createdAt,
}: PartyCardProps) {
  // En «ver juntos» la portada es la del título (CDN de AniList / TVmaze, sin optimizar)
  // Juegos con portada oficial (IGDB): fondo difuminado + la portada a la izquierda, como una estantería
  const official3x4 = !media ? officialCover(game) : null;
  const cover = media?.posterUrl ?? GAME_COVERS[game];

  return (
    <Link href={`/parties/${id}`} className="block group">
      <div className={`rounded-xl bg-[var(--card)] border overflow-hidden hover:border-orange-500/50 transition-all hover:shadow-lg hover:shadow-orange-500/5 ${official ? "party-official" : "border-[var(--card-border)]"}`}>

        {/* Cover image / header */}
        {official3x4 ? (
          <div className="relative h-28 w-full overflow-hidden">
            <img src={official3x4} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover scale-125 blur-xl opacity-60" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-black/30" />
            {official && <span className="party-official-tag"><BadgeCheck className="w-3.5 h-3.5" aria-hidden /> Evento oficial</span>}
            <div className="relative h-full flex items-end gap-3 px-3 py-2.5">
              <img src={official3x4} alt={`Portada oficial de ${GAME_LABELS[game]}`} loading="lazy"
                className="h-[92px] aspect-[3/4] rounded-md object-cover shadow-lg shadow-black/50 ring-1 ring-white/10 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:rotate-[-1deg]" />
              <div className="min-w-0 flex-1 flex flex-col gap-1 pb-0.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-white/70 truncate">{GAME_LABELS[game]}</span>
                <div className="flex items-end justify-between gap-2">
                  <h3 className="font-semibold text-sm text-white truncate group-hover:text-orange-300 transition-colors leading-tight">{name}</h3>
                  <Badge variant={statusVariant[status]} className="flex-shrink-0">{PARTY_STATUS_LABELS[status]}</Badge>
                </div>
              </div>
            </div>
          </div>
        ) : cover ? (
          <div className="relative h-28 w-full overflow-hidden">
            <Image
              src={cover}
              alt={media ? `Portada de ${media.title}` : GAME_LABELS[game]}
              fill
              unoptimized={!!media?.posterUrl}
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            {official && <span className="party-official-tag"><BadgeCheck className="w-3.5 h-3.5" aria-hidden /> Evento oficial</span>}
            {/* Name + badge on image */}
            <div className="absolute bottom-0 left-0 right-0 px-4 py-3 flex items-end justify-between gap-2">
              <h3 className="font-semibold text-sm text-white truncate group-hover:text-orange-300 transition-colors leading-tight">
                {name}
              </h3>
              <Badge variant={statusVariant[status]} className="flex-shrink-0">
                {PARTY_STATUS_LABELS[status]}
              </Badge>
            </div>
          </div>
        ) : (
          <div className="px-4 pt-4 flex items-start justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <GameIcon game={game} size="sm" />
              <h3 className="font-semibold text-sm text-white truncate group-hover:text-orange-300 transition-colors">
                {name}
              </h3>
            </div>
            <Badge variant={statusVariant[status]}>
              {PARTY_STATUS_LABELS[status]}
            </Badge>
          </div>
        )}

        <div className="px-4 pb-4 pt-3 flex flex-col gap-3">
          {/* Description */}
          {description && (
            <p className="text-xs text-[var(--muted-foreground)] line-clamp-2">
              {description}
            </p>
          )}

          {/* Tags */}
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="primary">{SKILL_LABELS[skillLevel]}</Badge>
            <Badge variant="default">{game === "OTHER" && gameLabel ? gameLabel : game === "POKEMON" && pokemonGame ? `Pokémon ${pokemonGame}` : media ? `📺 ${media.title}` : GAME_LABELS[game]}</Badge>
            {pokemonMode && <Badge variant="default">{POKEMON_MODE_LABELS[pokemonMode]?.split(" (")[0]}</Badge>}
            <Badge variant="default">{LANGUAGE_FLAG[language] ?? language.toUpperCase()}</Badge>
            {minecraftVersion && <Badge variant="default">{MINECRAFT_VERSION_LABELS[minecraftVersion]}</Badge>}
            {lolRoles && lolRoles.length > 0 && lolRoles.map((r) => (
              <Badge key={r} variant="default">{LOL_ROLE_LABELS[r]}</Badge>
            ))}
            {(lolRankMin || lolRankMax) && (
              <Badge variant="default">
                {lolRankMin ? LOL_RANK_LABELS[lolRankMin] : "Cualquier"} → {lolRankMax ? LOL_RANK_LABELS[lolRankMax] : "cualquier rango"}
              </Badge>
            )}
            {modded && <Badge variant="accent">Mods</Badge>}
          </div>

          {isValidSchedule(weeklyDay, weeklyTime) && (
            <div className={`party-sched ${official ? "party-sched--official" : ""}`}>
              <CalendarClock className="w-4 h-4 flex-shrink-0" aria-hidden />
              <span className="font-semibold">Cada {WEEKDAYS[weeklyDay].toLowerCase()} · {weeklyTime}</span>
              <span className="party-sched-when">{relativeSession(weeklyDay, weeklyTime!)}</span>
            </div>
          )}

          {/* Footer: creador y antigüedad a la izquierda, plazas a la derecha */}
          <div className="flex items-center justify-between gap-3 text-xs text-[var(--muted-foreground)]">
            <span className="flex items-center gap-1.5 min-w-0">
              {creatorName && (
                <>
                  <Avatar image={creatorImage} name={creatorName} size="sm" className="w-5 h-5 text-[10px]" />
                  <span className="truncate text-[var(--foreground)]">{creatorName}</span>
                  <span aria-hidden>·</span>
                </>
              )}
              <span className="whitespace-nowrap">{formatRelativeTime(createdAt)}</span>
            </span>
            <span className="flex items-center gap-1.5 flex-shrink-0" aria-label={`${memberCount} de ${maxPlayers} jugadores`}>
              {maxPlayers <= 10 && (
                <span className="flex gap-0.5" aria-hidden>
                  {Array.from({ length: maxPlayers }, (_, i) => (
                    <span key={i} className={`w-1.5 h-3 rounded-full ${i < memberCount ? "bg-[var(--accent)]" : "bg-[var(--card-border)]"}`} />
                  ))}
                </span>
              )}
              <span className="font-semibold text-[var(--foreground)] tabular-nums">{memberCount}/{maxPlayers}</span>
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
