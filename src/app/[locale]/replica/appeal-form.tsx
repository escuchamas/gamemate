"use client";

import { useActionState } from "react";
import { submitAppealAction, type Result } from "@/actions/moderation";

export function AppealForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<Result, FormData>(submitAppealAction, {});
  if (state.success) return <p role="status" className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/10 p-4 text-sm text-white">{state.success}</p>;
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="t" value={token} />
      <label className="text-sm text-white" htmlFor="appeal-msg">Tu versión</label>
      <textarea id="appeal-msg" name="message" required minLength={20} maxLength={2000} rows={7}
        placeholder="Cuéntanos qué pasó, con el contexto que creas importante. Si hay alguna prueba (capturas, nombres de party), indícalo."
        className="w-full rounded-xl border border-[var(--card-border)] bg-[var(--muted)] p-3 text-sm text-white placeholder:text-[var(--muted-foreground)] focus:outline-none focus:border-orange-500" />
      {state.error && <p role="alert" className="text-sm text-red-400">{state.error}</p>}
      <button disabled={pending} className="hero-cta self-start disabled:opacity-60">{pending ? "Enviando…" : "Enviar mi versión"}</button>
    </form>
  );
}
