"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Plus, X, Search, Loader2, Gamepad2 } from "lucide-react";
import { addUserGameAction, removeUserGameAction } from "@/actions/user-games";
import { igdbCover, MAX_USER_GAMES } from "@/lib/catalog";

export type MyGame = { id: string; name: string; coverImageId: string | null; year: number | null };
type Result = { igdbId: number; name: string; coverImageId: string | null; year: number | null; genres: string[] };

// «Mis juegos»: portadas oficiales (IGDB) que identifican al jugador en su perfil
export function MyGames({ initial }: { initial: MyGame[] }) {
  const [games, setGames] = useState(initial);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const ctrl = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setGames(initial), [initial]);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setResults([]); setLoading(false); return; }
    setLoading(true);
    const t = setTimeout(async () => {
      ctrl.current?.abort();
      ctrl.current = new AbortController();
      try {
        const r = await fetch(`/api/games/search?q=${encodeURIComponent(term)}`, { signal: ctrl.current.signal });
        const d = await r.json();
        if (!r.ok) { setMsg(d.error ?? "No se pudo buscar"); setResults([]); }
        else { setMsg(null); setResults(d.results); }
      } catch (e) {
        if ((e as Error).name !== "AbortError") setMsg("No se pudo buscar");
      } finally {
        setLoading(false);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [q]);

  const full = games.length >= MAX_USER_GAMES;

  function add(r: Result) {
    start(async () => {
      const res = await addUserGameAction(r.igdbId);
      if (res.error) { setMsg(res.error); return; }
      setMsg(`${r.name} añadido`);
      // La lista real llega al revalidar; mientras, se muestra al momento
      setGames((g) => g.some((x) => x.name === r.name) ? g : [...g, { id: `tmp-${r.igdbId}`, name: r.name, coverImageId: r.coverImageId, year: r.year }]);
    });
  }

  function remove(g: MyGame) {
    setGames((list) => list.filter((x) => x.id !== g.id));
    start(async () => { await removeUserGameAction(g.id); });
  }

  return (
    <section className="rounded-xl bg-[var(--card)] border border-[var(--card-border)] p-5">
      <div className="flex items-center justify-between gap-3 mb-1">
        <h2 className="font-semibold text-white">Mis juegos</h2>
        <span className="text-xs text-[var(--muted-foreground)]">{games.length}/{MAX_USER_GAMES}</span>
      </div>
      <p className="text-xs text-[var(--muted-foreground)] mb-4">Los juegos a los que juegas. Salen en tu perfil para que la gente sepa con quién puede jugar.</p>

      <ul className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
        {games.map((g) => (
          <li key={g.id} className="relative group">
            <div className="aspect-[3/4] rounded-lg overflow-hidden border border-[var(--card-border)] bg-[var(--muted)]">
              {igdbCover(g.coverImageId) ? (
                <img src={igdbCover(g.coverImageId)!} alt={`Portada de ${g.name}`} loading="lazy" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-2 text-center text-[11px] text-[var(--muted-foreground)]">{g.name}</div>
              )}
            </div>
            <p className="mt-1 text-[11px] text-white truncate" title={g.name}>{g.name}</p>
            <button type="button" onClick={() => remove(g)} aria-label={`Quitar ${g.name}`}
              className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/75 text-white flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity">
              <X className="w-3.5 h-3.5" />
            </button>
          </li>
        ))}
        {!full && (
          <li>
            <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
              className="w-full aspect-[3/4] rounded-lg border-2 border-dashed border-[var(--card-border)] text-[var(--muted-foreground)] hover:border-orange-500/60 hover:text-white flex flex-col items-center justify-center gap-1 transition-colors">
              <Plus className="w-5 h-5" aria-hidden />
              <span className="text-[11px]">Añadir</span>
            </button>
          </li>
        )}
      </ul>

      {open && !full && (
        <div className="mt-4">
          <label className="relative block">
            <span className="sr-only">Buscar un juego</span>
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" aria-hidden />
            <input ref={inputRef} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca un juego: Valorant, Elden Ring, Pokémon Infinite Fusion…"
              className="w-full pl-9 pr-9 py-2.5 rounded-lg bg-[var(--muted)] border border-[var(--card-border)] text-sm text-white placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-orange-500" />
            {(loading || pending) && <Loader2 className="w-4 h-4 animate-spin absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted-foreground)]" aria-hidden />}
          </label>
          {results.length > 0 && (
            <ul className="mt-3 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {results.map((r) => {
                const have = games.some((g) => g.name === r.name);
                return (
                  <li key={r.igdbId}>
                    <button type="button" disabled={have || pending} onClick={() => add(r)} aria-pressed={have}
                      className={`w-full text-left rounded-lg overflow-hidden border transition-colors ${have ? "border-orange-500 opacity-60" : "border-[var(--card-border)] hover:border-orange-500"}`}>
                      <div className="aspect-[3/4] bg-[var(--muted)]">
                        {igdbCover(r.coverImageId) ? (
                          <img src={igdbCover(r.coverImageId)!} alt="" loading="lazy" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[var(--muted-foreground)]"><Gamepad2 className="w-6 h-6" aria-hidden /></div>
                        )}
                      </div>
                      <div className="px-1.5 py-1">
                        <p className="text-[11px] text-white leading-tight line-clamp-2">{r.name}</p>
                        {r.year && <p className="text-[10px] text-[var(--muted-foreground)]">{r.year}</p>}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {!loading && q.trim().length >= 2 && results.length === 0 && !msg && (
            <p className="mt-3 text-xs text-[var(--muted-foreground)]">No encontramos ese juego. Prueba con el nombre en inglés.</p>
          )}
        </div>
      )}
      {msg && <p className="mt-3 text-xs text-[var(--muted-foreground)]" role="status">{msg}</p>}
      <p className="mt-4 text-[10px] text-[var(--muted-foreground)]">
        Datos y portadas de <a href="https://www.igdb.com" target="_blank" rel="noopener" className="underline">IGDB.com</a>
      </p>
    </section>
  );
}
