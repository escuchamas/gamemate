"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { LayoutGrid, Gauge, Activity, ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { GameIcon } from "@/components/game-icon";

const GAME_VALUES = ["MINECRAFT", "PROJECT_ZOMBOID", "LEAGUE_OF_LEGENDS", "POKEMON", "WATCH", "OTHER"] as const;
const SKILLS = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"] as const;
const STATUS_OPTIONS = [
  { value: "", label: "Estado" },
  { value: "OPEN", label: "Abiertas" },
  { value: "FULL", label: "Llenas (lobby)" },
  { value: "IN_GAME", label: "En partida" },
];

// Fila «pestañas + botón Filtros»; los desplegables quedan escondidos hasta pulsar Filtros
export function PartiesFilter({ game, skill, status, children }: { game?: string; skill?: string; status?: string; children?: ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const active = [game, skill, status].filter(Boolean).length;
  const ts = useTranslations("skill");
  const tg = useTranslations("games");

  function update(newGame: string, newSkill: string, newStatus: string) {
    const params = new URLSearchParams();
    if (newGame) params.set("game", newGame);
    if (newSkill) params.set("skill", newSkill);
    if (newStatus) params.set("status", newStatus);
    router.push(`/parties${params.toString() ? `?${params}` : ""}`);
  }

  const on = (v?: string) => (v ? " pf-select--on" : "");

  // Una sola fila de tres desplegables (juego, nivel, estado): en móvil ocupa una línea
  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0">{children}</div>
        <button type="button" aria-expanded={open} aria-controls="pf-panel" onClick={() => setOpen((o) => !o)} className={`pf-toggle${active ? " pf-toggle--on" : ""}`}>
          <SlidersHorizontal className="w-4 h-4" aria-hidden />
          <span>Filtros</span>
          {active > 0 && <span className="pf-toggle-n" aria-label={`${active} activos`}>{active}</span>}
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
        </button>
      </div>
      <div id="pf-panel" className={`pf-panel${open ? " pf-panel--open" : ""}`} inert={!open}>
       <div className="min-h-0">
        <div className="pt-3 flex flex-col gap-2">
    <div className="pf-row" role="group" aria-label="Filtrar parties">
      <label className={`pf-select pf-select--game${on(game)}`}>
        {game ? <GameIcon game={game} size="sm" className="pf-select-game" /> : <LayoutGrid className="pf-select-ico" aria-hidden />}
        <span className="sr-only">Juego</span>
        <select value={game ?? ""} onChange={(e) => update(e.target.value, skill ?? "", status ?? "")}>
          <option value="">Juego</option>
          {GAME_VALUES.map((g) => <option key={g} value={g}>{tg(g)}</option>)}
        </select>
        <ChevronDown className="pf-select-chev" aria-hidden />
      </label>
      <label className={`pf-select${on(skill)}`}>
        <Gauge className="pf-select-ico pf-select-ico--opt" aria-hidden />
        <span className="sr-only">Nivel</span>
        <select value={skill ?? ""} onChange={(e) => update(game ?? "", e.target.value, status ?? "")}>
          <option value="">Nivel</option>
          {SKILLS.map((s) => <option key={s} value={s}>{ts(s)}</option>)}
        </select>
        <ChevronDown className="pf-select-chev" aria-hidden />
      </label>
      <label className={`pf-select${on(status)}`}>
        <Activity className="pf-select-ico pf-select-ico--opt" aria-hidden />
        <span className="sr-only">Estado</span>
        <select value={status ?? ""} onChange={(e) => update(game ?? "", skill ?? "", e.target.value)}>
          {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChevronDown className="pf-select-chev" aria-hidden />
      </label>
    </div>
          {active > 0 && (
            <button type="button" onClick={() => update("", "", "")} className="pf-clear"><X className="w-3.5 h-3.5" aria-hidden /> Quitar filtros</button>
          )}
        </div>
       </div>
      </div>
    </div>
  );
}
