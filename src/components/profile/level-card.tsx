import { Sprout, Crown, HeartHandshake, CalendarCheck, Flag, Shield, Lock, Swords, Star, Award, Users } from "lucide-react";
import { ACHIEVEMENTS, XP_RULES, type AchievementId, type XpInfo } from "@/lib/xp";

const ICONS: Record<AchievementId, typeof Sprout> = { FIRST_PARTY: Sprout, HOST: Crown, GOOD_MATE: HeartHandshake, THURSDAY: CalendarCheck, FOUNDER: Flag, GUARDIAN: Shield };

// Tarjeta «Nivel y logros»: barra de experiencia, de dónde sale y logros (bloqueados en gris)
export function LevelCard({ info, own = true }: { info: XpInfo; own?: boolean }) {
  const toNext = info.nextLevel - info.xp;
  const s = info.stats;
  const rows = [
    { Icon: Swords, label: "Parties completadas", v: s.played, xp: s.played * XP_RULES.played },
    { Icon: Crown, label: "Parties llenas como anfitrión", v: s.hostedFull, xp: s.hostedFull * XP_RULES.hostedFull },
    { Icon: CalendarCheck, label: "Sesiones de evento", v: s.official, xp: s.official * XP_RULES.official },
    { Icon: Star, label: "Valoraciones recibidas", v: s.ratings, xp: s.goodStars * XP_RULES.perStar },
    { Icon: Award, label: "Badges de la comunidad", v: s.badges, xp: s.badges * XP_RULES.badge },
  ];
  return (
    <section className="lvl-card" aria-labelledby="lvl-title">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[.14em] text-[#5eead4]">{info.tier}</p>
          <h2 id="lvl-title" className="text-2xl font-extrabold text-white leading-tight">Nivel {info.level}</h2>
        </div>
        <p className="text-sm text-white font-semibold tabular-nums">{info.xp} <span className="text-[var(--muted-foreground)] font-normal">XP</span></p>
      </div>
      <div className="lvl-bar" role="progressbar" aria-valuemin={info.levelStart} aria-valuemax={info.nextLevel} aria-valuenow={info.xp} aria-label="Experiencia para el siguiente nivel">
        <span style={{ width: `${Math.max(info.pct, 2)}%` }} />
      </div>
      <p className="text-xs text-[var(--muted-foreground)]">{own ? `Te faltan ${toNext} XP para el nivel ${info.level + 1}` : `${toNext} XP para el nivel ${info.level + 1}`}</p>

      {own && (
        <details className="lvl-how">
          <summary>¿De dónde sale tu experiencia?</summary>
          <ul className="mt-2 flex flex-col gap-1.5">
            {rows.map(({ Icon, label, v, xp }) => (
              <li key={label} className="flex items-center gap-2 text-xs">
                <Icon className="w-3.5 h-3.5 text-[var(--accent)] flex-shrink-0" aria-hidden />
                <span className="flex-1 text-[var(--muted-foreground)]">{label} <span className="text-white">({v})</span></span>
                <span className="text-white tabular-nums">+{xp}</span>
              </li>
            ))}
            <li className="flex items-center gap-2 text-xs">
              <Users className="w-3.5 h-3.5 text-[var(--accent)] flex-shrink-0" aria-hidden />
              <span className="flex-1 text-[var(--muted-foreground)]">Logros <span className="text-white">({info.achievements.length})</span></span>
              <span className="text-white tabular-nums">+{info.achievements.length * XP_RULES.achievement}</span>
            </li>
          </ul>
          <p className="mt-2 text-[11px] text-[var(--muted-foreground)]">Cuenta cuando el líder la cierra y confirma al menos la mitad del grupo, tú incluido (+{XP_RULES.played}, una al día como mucho). Cada estrella de las valoraciones de 3★ o más suma +{XP_RULES.perStar}; las malas no restan. <a href="/es/guias/niveles-experiencia-y-reputacion" className="underline hover:text-white">Cómo funciona</a></p>
        </details>
      )}

      <h3 className="text-sm font-semibold text-white mt-4 mb-2">Logros</h3>
      <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {ACHIEVEMENTS.map((a) => {
          const on = info.achievements.includes(a.id);
          const Icon = on ? ICONS[a.id] : Lock;
          return (
            <li key={a.id} className={`lvl-ach${on ? " lvl-ach--on" : ""}`} title={a.desc}>
              <span className="lvl-ach-ico"><Icon className="w-4 h-4" aria-hidden /></span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-white truncate">{a.name}</span>
                <span className="block text-[10px] leading-tight text-[var(--muted-foreground)] line-clamp-2">{a.desc}</span>
              </span>
              <span className="sr-only">{on ? "(conseguido)" : "(bloqueado)"}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
