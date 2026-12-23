"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { LayoutGrid, Gauge, Activity, ChevronDown } from "lucide-react";
import { GameIcon } from "@/components/game-icon";

const GAME_VALUES = ["MINECRAFT", "PROJECT_ZOMBOID", "LEAGUE_OF_LEGENDS", "POKEMON", "WATCH", "OTHER"] as const;
const SKILLS = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"] as const;
const STATUS_OPTIONS = [
  { value: "", label: "Estado: todas" },
  { value: "OPEN", label: "Abiertas" },
  { value: "FULL", label: "Llenas (lobby)" },
  { value: "IN_GAME", label: "En partida" },
];

export function PartiesFilter({ game, skill, status }: { game?: string; skill?: string; status?: string }) {
  const router = useRouter();
  const tp = useTranslations("parties");
  const ts = useTranslations("skill");
  const tg = useTranslations("games");

  function update(newGame: string, newSkill: string, newStatus: string) {
    const params = new URLSearchParams();
    if (newGame) params.set("game", newGame);
    if (newSkill) params.set("skill", newSkill);
    if (newStatus) params.set("status", newStatus);
    router.push(`/parties${params.toString() ? `?${params}` : ""}`);
  }

  const chip = (on: boolean) => `pf-chip ${on ? "pf-chip--on" : ""}`;

  return (
    <div className="flex flex-col gap-3">
      <div className="pf-chips" role="group" aria-label="Filtrar por juego">
        <button type="button" aria-pressed={!game} className={chip(!game)} onClick={() => update("", skill ?? "", status ?? "")}>
          <span className="pf-chip-ico"><LayoutGrid className="w-3.5 h-3.5" aria-hidden /></span>
          {tp("allGames")}
        </button>
        {GAME_VALUES.map((g) => (
          <button key={g} type="button" aria-pressed={game === g} className={chip(game === g)} onClick={() => update(game === g ? "" : g, skill ?? "", status ?? "")}>
            <GameIcon game={g} size="sm" className="!w-6 !h-6 !rounded-full" />
            {tg(g)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-2">
        <label className="pf-select">
          <Gauge className="pf-select-ico" aria-hidden />
          <span className="sr-only">Nivel</span>
          <select value={skill ?? ""} onChange={(e) => update(game ?? "", e.target.value, status ?? "")}>
            <option value="">{tp("allLevels")}</option>
            {SKILLS.map((s) => <option key={s} value={s}>{ts(s)}</option>)}
          </select>
          <ChevronDown className="pf-select-chev" aria-hidden />
        </label>
        <label className="pf-select">
          <Activity className="pf-select-ico" aria-hidden />
          <span className="sr-only">Estado</span>
          <select value={status ?? ""} onChange={(e) => update(game ?? "", skill ?? "", e.target.value)}>
            {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <ChevronDown className="pf-select-chev" aria-hidden />
        </label>
      </div>
    </div>
  );
}
