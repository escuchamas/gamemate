"use client";

import { useActionState } from "react";
import { addModeratorAction, type Result } from "@/actions/moderation";

export function AddModForm() {
  const [state, action, pending] = useActionState<Result, FormData>(addModeratorAction, {});
  return (
    <form action={action} className="flex flex-col gap-2 rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-4">
      <label htmlFor="mod-q" className="text-sm font-semibold text-white">Añadir moderador</label>
      <div className="flex gap-2">
        <input id="mod-q" name="q" required placeholder="@usuario o email" className="flex-1 rounded-lg border border-[var(--card-border)] bg-[var(--muted)] px-3 py-2 text-sm text-white focus:outline-none focus:border-orange-500" />
        <button disabled={pending} className="hero-cta !h-10 disabled:opacity-60">{pending ? "…" : "Añadir"}</button>
      </div>
      <p className="text-xs text-[var(--muted-foreground)]">Entra sin ningún permiso: tú decides qué puede hacer.</p>
      {state.error && <p role="alert" className="text-sm text-red-400">{state.error}</p>}
      {state.success && <p role="status" className="text-sm text-[var(--accent)]">{state.success}</p>}
    </form>
  );
}
