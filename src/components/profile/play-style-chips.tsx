import { Mic, MicOff, Zap, Trophy, Smile, BookOpen, MessageCircle, Sprout, Swords, Flame, Crown } from "lucide-react";
import { VOICE_PREFS, GOALS, LEVELS } from "@/lib/catalog";

const VOICE_ICONS = { REQUIRED: Mic, PREFERRED: Mic, NO_VOICE: MicOff, ANY: Zap } as const;
const GOAL_ICONS = { TRYHARD: Trophy, CASUAL: Smile, LEARNING: BookOpen, SOCIAL: MessageCircle } as const;
const LEVEL_ICONS = [Sprout, Swords, Flame, Crown] as const;

const has = <T extends object>(o: T, k: string | null | undefined): k is Extract<keyof T, string> => !!k && Object.hasOwn(o, k);

// Etiquetas de «cómo juega» un jugador: voz, objetivo y nivel. Sin datos, no pinta nada.
export function PlayStyleChips({ voicePref, goal, overallLevel, size = "md" }: { voicePref?: string | null; goal?: string | null; overallLevel?: number | null; size?: "sm" | "md" }) {
  const chips: { key: string; Icon: typeof Mic; text: string }[] = [];
  if (has(VOICE_PREFS, voicePref)) chips.push({ key: "v", Icon: VOICE_ICONS[voicePref], text: VOICE_PREFS[voicePref].label });
  if (has(GOALS, goal)) chips.push({ key: "g", Icon: GOAL_ICONS[goal], text: GOALS[goal].label });
  if (overallLevel && overallLevel >= 1 && overallLevel <= 4) chips.push({ key: "l", Icon: LEVEL_ICONS[overallLevel - 1], text: LEVELS[overallLevel - 1] });
  if (chips.length === 0) return null;

  const cls = size === "sm" ? "text-[10px] px-1.5 py-0.5 gap-1" : "text-xs px-2.5 py-1 gap-1.5";
  const icon = size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5";
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Cómo juega">
      {chips.map(({ key, Icon, text }) => (
        <li key={key} className={`inline-flex items-center rounded-full border border-[var(--card-border)] bg-[var(--muted)] text-[var(--foreground)] ${cls}`}>
          <Icon className={`${icon} text-[var(--accent)]`} aria-hidden />{text}
        </li>
      ))}
    </ul>
  );
}
