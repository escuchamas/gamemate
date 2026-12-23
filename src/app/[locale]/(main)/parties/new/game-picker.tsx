"use client";

import { useEffect, useRef, useState } from "react";
import { Search, PenLine } from "lucide-react";
import { igdbCover, officialCover } from "@/lib/catalog";

export type PickedGame = { game: "MINECRAFT" | "PROJECT_ZOMBOID" | "LEAGUE_OF_LEGENDS" | "POKEMON" | "OTHER"; gameLabel: string; igdbId: number | null; coverImageId: string | null; pokemonGame?: string };
type Result = { igdbId: number; name: string; coverImageId: string | null; year: number | null };

const FREQUENT: { game: PickedGame["game"]; label: string; desc: string; img: string }[] = [
  { game: "MINECRAFT", label: "Minecraft", desc: "Survival, creativo, modpacks", img: officialCover("MINECRAFT")! },
  { game: "LEAGUE_OF_LEGENDS", label: "League of Legends", desc: "Ranked, normal, ARAM", img: officialCover("LEAGUE_OF_LEGENDS")! },
  { game: "PROJECT_ZOMBOID", label: "Project Zomboid", desc: "Supervivencia cooperativa", img: officialCover("PROJECT_ZOMBOID")! },
  { game: "POKEMON", label: "Pokémon", desc: "Dualocke, Soul Link, Nuzlocke", img: "/games/pokemon.jpg" },
];

// Un resultado del buscador que es uno de «nuestros» juegos entra en su flujo especial
function classify(r: Result): PickedGame {
  const n = r.name.toLowerCase();
  if (/^minecraft\b/.test(n) && !/dungeons|legends|story mode|earth/.test(n)) return { game: "MINECRAFT", gameLabel: "", igdbId: r.igdbId, coverImageId: r.coverImageId };
  if (n === "league of legends") return { game: "LEAGUE_OF_LEGENDS", gameLabel: "", igdbId: r.igdbId, coverImageId: r.coverImageId };
  if (n.startsWith("project zomboid")) return { game: "PROJECT_ZOMBOID", gameLabel: "", igdbId: r.igdbId, coverImageId: r.coverImageId };
  if (/pok[eé]mon/.test(n) && !/go\b|unite|cafe|caf[eé]|sleep|tcg|trading card/.test(n)) return { game: "POKEMON", gameLabel: "", igdbId: r.igdbId, coverImageId: r.coverImageId, pokemonGame: r.name.replace(/^pok[eé]mon:?\s*/i, "") };
  return { game: "OTHER", gameLabel: r.name, igdbId: r.igdbId, coverImageId: r.coverImageId };
}

export function GamePicker({ onPick, onManual }: { onPick: (g: PickedGame) => void; onManual: () => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const ctrl = useRef<AbortController | null>(null);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setResults([]); setErr(""); return; }
    const t = setTimeout(async () => {
      ctrl.current?.abort();
      ctrl.current = new AbortController();
      setLoading(true);
      try {
        const r = await fetch(`/api/games/search?q=${encodeURIComponent(term)}`, { signal: ctrl.current.signal });
        const j = await r.json();
        if (j.error) { setErr(j.error); setResults([]); } else { setErr(""); setResults(j.results ?? []); }
      } catch { /* búsqueda cancelada */ } finally { setLoading(false); }
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const searching = q.trim().length >= 2;

  return (
    <div className="flex flex-col gap-4">
      <label className="chat-search !h-12">
        <Search className="w-5 h-5 text-[var(--muted-foreground)]" aria-hidden />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} autoFocus placeholder="Busca tu juego…" aria-label="Buscar juego" />
      </label>

      {searching ? (
        <div className="flex flex-col gap-2" aria-live="polite">
          {loading && results.length === 0 && <p className="text-sm text-[var(--muted-foreground)] px-1">Buscando…</p>}
          {err && <p className="text-sm text-red-400 px-1">{err}</p>}
          {!loading && !err && results.length === 0 && <p className="text-sm text-[var(--muted-foreground)] px-1">No encontramos «{q.trim()}».</p>}
          {results.map((r) => (
            <button key={r.igdbId} type="button" onClick={() => onPick(classify(r))}
              className="flex items-center gap-3 p-2.5 rounded-xl border border-[var(--card-border)] bg-[var(--card)] hover:border-orange-500/50 text-left transition-colors">
              {igdbCover(r.coverImageId, "cover_small")
                ? <img src={igdbCover(r.coverImageId, "cover_small")!} alt="" loading="lazy" className="w-11 aspect-[3/4] rounded-md object-cover flex-shrink-0" />
                : <span className="w-11 aspect-[3/4] rounded-md bg-[var(--muted)] flex-shrink-0" aria-hidden />}
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-white truncate">{r.name}</span>
                {r.year && <span className="block text-xs text-[var(--muted-foreground)]">{r.year}</span>}
              </span>
            </button>
          ))}
          <button type="button" onClick={onManual} className="flex items-center gap-2 px-1 py-2 text-sm text-orange-300 hover:text-orange-200">
            <PenLine className="w-4 h-4" aria-hidden /> ¿No aparece? Escríbelo a mano
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)] px-1">Frecuentes</p>
          <div className="grid grid-cols-2 gap-3">
            {FREQUENT.map((f) => (
              <button key={f.game} type="button" onClick={() => onPick({ game: f.game, gameLabel: "", igdbId: null, coverImageId: null })}
                className="group relative overflow-hidden rounded-xl border border-[var(--card-border)] text-left aspect-[4/3] hover:border-orange-500/60 transition-colors">
                <img src={f.img} alt="" className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
                <span className="absolute bottom-0 left-0 right-0 p-2.5">
                  <span className="block text-sm font-bold text-white leading-tight">{f.label}</span>
                  <span className="block text-[11px] text-white/70 truncate">{f.desc}</span>
                </span>
              </button>
            ))}
          </div>
          <button type="button" onClick={onManual} className="flex items-center gap-2 px-1 py-2 text-sm text-[var(--muted-foreground)] hover:text-white">
            <PenLine className="w-4 h-4" aria-hidden /> Otro juego: escribirlo a mano
          </button>
        </div>
      )}
    </div>
  );
}
