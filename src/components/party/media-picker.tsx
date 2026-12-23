"use client";

import { useEffect, useState } from "react";
import type { MediaKind, MediaResult } from "@/lib/media";

// Buscador de series / anime con portadas para el asistente de crear party.
export function MediaPicker({
  kind,
  selected,
  onSelect,
}: {
  kind: MediaKind;
  selected: MediaResult | null;
  onSelect: (m: MediaResult) => void;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<MediaResult[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    // Espera a que se deje de escribir para no lanzar una búsqueda por letra
    const t = setTimeout(async () => {
      setState("loading");
      try {
        const res = await fetch(`/api/media/search?kind=${kind}&q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        const json = (await res.json()) as { results: MediaResult[] };
        setResults(json.results);
        setState(res.ok ? "idle" : "error");
      } catch {
        if (!ctrl.signal.aborted) setState("error");
      }
    }, 450);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q, kind]);

  const shown = q.trim().length < 2 ? [] : results;

  return (
    <div className="flex flex-col gap-4">
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={kind === "ANIME" ? "Ej: Frieren, One Piece, Shingeki no Kyojin…" : "Ej: Breaking Bad, La Casa de Papel, The Last of Us…"}
        autoFocus
        maxLength={80}
        className="w-full px-4 py-3 rounded-xl bg-[var(--muted)] border border-[var(--card-border)] text-white placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-orange-500 text-base"
      />

      {state === "loading" && <p className="text-sm text-[var(--muted-foreground)]">Buscando…</p>}
      {state === "error" && <p className="text-sm text-amber-400">El catálogo no responde ahora mismo. Prueba en un momento.</p>}
      {state === "idle" && q.trim().length >= 2 && shown.length === 0 && (
        <p className="text-sm text-[var(--muted-foreground)]">Sin resultados. Prueba con el título en inglés o en romaji.</p>
      )}

      {shown.length > 0 && (
        <ul className="grid grid-cols-3 sm:grid-cols-4 gap-3 max-h-[52vh] overflow-y-auto pr-1">
          {shown.map((m) => {
            const active = selected?.source === m.source && selected.externalId === m.externalId;
            return (
              <li key={`${m.source}-${m.externalId}`}>
                <button
                  type="button"
                  onClick={() => onSelect(m)}
                  aria-pressed={active}
                  className={`w-full text-left rounded-xl overflow-hidden border transition-all ${
                    active ? "border-orange-500 ring-2 ring-orange-500" : "border-[var(--card-border)] hover:border-orange-500/50"
                  } bg-[var(--card)]`}
                >
                  <div className="aspect-[2/3] bg-[var(--muted)]">
                    {m.posterUrl ? (
                      <img src={m.posterUrl} alt={`Portada de ${m.title}`} loading="lazy" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-3xl">📺</div>
                    )}
                  </div>
                  <div className="p-2">
                    <p className="text-xs font-medium text-white line-clamp-2">{m.title}</p>
                    <p className="text-[11px] text-[var(--muted-foreground)]">
                      {[m.year, m.episodes ? `${m.episodes} cap.` : null].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-[11px] text-[var(--muted-foreground)]">
        {kind === "ANIME" ? (
          <>Datos de anime: <a href="https://anilist.co" target="_blank" rel="noopener" className="underline">AniList</a></>
        ) : (
          <>Datos de series: <a href="https://www.tvmaze.com" target="_blank" rel="noopener" className="underline">TVmaze</a> (CC BY-SA)</>
        )}
      </p>
    </div>
  );
}
