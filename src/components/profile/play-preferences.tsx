"use client";

import { useState, useTransition } from "react";
import { Mic, MicOff, Zap, Trophy, Smile, BookOpen, MessageCircle, Flame, Sprout, Swords, Crown } from "lucide-react";
import { savePreferencesAction } from "@/actions/user-games";
import { VOICE_PREFS, GOALS, LEVELS } from "@/lib/catalog";

const VOICE_ICONS = { REQUIRED: Mic, PREFERRED: Mic, NO_VOICE: MicOff, ANY: Zap } as const;
const GOAL_ICONS = { TRYHARD: Trophy, CASUAL: Smile, LEARNING: BookOpen, SOCIAL: MessageCircle } as const;
const LEVEL_ICONS = [Sprout, Swords, Flame, Crown] as const;

// Cómo te gusta jugar: voz, objetivo y nivel. Se guarda al tocar cada opción.
export function PlayPreferences({ voicePref, goal, overallLevel }: { voicePref: string | null; goal: string | null; overallLevel: number | null }) {
  const [voice, setVoice] = useState(voicePref);
  const [g, setG] = useState(goal);
  const [level, setLevel] = useState(overallLevel ?? 2);
  const [levelSet, setLevelSet] = useState(overallLevel != null);
  const [saved, setSaved] = useState<string | null>(null);
  const [, start] = useTransition();

  const save = (p: Parameters<typeof savePreferencesAction>[0]) =>
    start(async () => { const r = await savePreferencesAction(p); setSaved(r.error ?? "Guardado"); });

  const card = (on: boolean) =>
    `flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${on ? "border-orange-500 bg-orange-600/15" : "border-[var(--card-border)] bg-[var(--muted)] hover:border-orange-500/40"}`;
  const LevelIcon = LEVEL_ICONS[level - 1];

  return (
    <section className="rounded-xl bg-[var(--card)] border border-[var(--card-border)] p-5 flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-white">Cómo juegas</h2>
        {saved && <span className="text-xs text-[var(--muted-foreground)]" role="status">{saved}</span>}
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-white mb-1">Voz</legend>
        <p className="text-xs text-[var(--muted-foreground)] mb-3">¿Te gusta hablar mientras juegas?</p>
        <div className="grid sm:grid-cols-2 gap-2">
          {(Object.keys(VOICE_PREFS) as (keyof typeof VOICE_PREFS)[]).map((k) => {
            const Icon = VOICE_ICONS[k];
            return (
              <button key={k} type="button" aria-pressed={voice === k} onClick={() => { setVoice(k); save({ voicePref: k }); }} className={card(voice === k)}>
                <Icon className="w-5 h-5 text-[var(--accent)] flex-shrink-0" aria-hidden />
                <span><span className="block text-sm text-white font-medium">{VOICE_PREFS[k].label}</span><span className="block text-xs text-[var(--muted-foreground)]">{VOICE_PREFS[k].desc}</span></span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium text-white mb-1">Objetivo</legend>
        <p className="text-xs text-[var(--muted-foreground)] mb-3">¿Qué buscas sacar de tus partidas?</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(Object.keys(GOALS) as (keyof typeof GOALS)[]).map((k) => {
            const Icon = GOAL_ICONS[k];
            return (
              <button key={k} type="button" aria-pressed={g === k} onClick={() => { setG(k); save({ goal: k }); }} className={card(g === k)}>
                <Icon className="w-5 h-5 text-[var(--accent)] flex-shrink-0" aria-hidden />
                <span className="text-sm text-white font-medium">{GOALS[k].label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium text-white mb-1">Nivel general</legend>
        <p className="text-xs text-[var(--muted-foreground)] mb-3">¿Cómo valorarías tu nivel de juego en general?</p>
        <div className="rounded-xl border border-[var(--card-border)] bg-[var(--muted)] p-4">
          <div className="flex items-center gap-3 mb-4">
            <LevelIcon className="w-7 h-7 text-orange-400" aria-hidden />
            <div>
              <p className="text-white font-semibold">{levelSet ? LEVELS[level - 1] : "Sin indicar"}</p>
              <p className="text-xs text-[var(--muted-foreground)]">Nivel {level} / 4</p>
            </div>
          </div>
          <input type="range" min={1} max={4} step={1} value={level} aria-label="Nivel general" aria-valuetext={LEVELS[level - 1]}
            onChange={(e) => { setLevel(Number(e.target.value)); setLevelSet(true); }}
            onPointerUp={() => save({ overallLevel: level })}
            onKeyUp={() => save({ overallLevel: level })}
            className="w-full accent-orange-500" />
          {/* Etiquetas en la misma posición que cada paso de la barra */}
          <div className="relative h-4 mt-1 text-[11px] text-[var(--muted-foreground)]">
            {LEVELS.map((l, i) => (
              <span key={l} className={`absolute top-0 whitespace-nowrap ${i === level - 1 ? "text-white font-medium" : ""}`}
                style={{ left: `${(i / 3) * 100}%`, transform: i === 0 ? "none" : i === 3 ? "translateX(-100%)" : "translateX(-50%)" }}>{l}</span>
            ))}
          </div>
        </div>
      </fieldset>
    </section>
  );
}
