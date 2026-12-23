"use client";

import { useActionState } from "react";
import { saveFeaturedAction, type FeaturedResult } from "@/actions/featured";
import { ImageUploader } from "@/components/fangames/image-uploader";

export type FeaturedDraft = { id?: string; kicker: string; title: string; subtitle: string; ctaLabel: string; href: string; startsAt: string; endsAt: string; imageUrl: string | null };

const field = "w-full rounded-lg border border-[var(--card-border)] bg-[var(--muted)] px-3 py-2 text-sm text-white focus:outline-none focus:border-orange-500";

export function FeaturedForm({ draft }: { draft: FeaturedDraft }) {
  const [state, action, pending] = useActionState<FeaturedResult, FormData>(saveFeaturedAction, {});
  return (
    <form action={action} className="flex flex-col gap-3 rounded-xl border border-[var(--card-border)] bg-[var(--card)] p-5" key={draft.id ?? "new"}>
      <h2 className="font-semibold text-white">{draft.id ? "Editar destacado" : "Nuevo destacado"}</h2>
      {draft.id && <input type="hidden" name="id" value={draft.id} />}
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-xs text-[var(--muted-foreground)]">Rótulo (arriba, en pequeño)
          <input name="kicker" required maxLength={40} defaultValue={draft.kicker} placeholder="Concurso de mundos" className={field} />
        </label>
        <label className="text-xs text-[var(--muted-foreground)]">Título
          <input name="title" required maxLength={100} defaultValue={draft.title} placeholder="Temporada 1: el mejor mundo gana" className={field} />
        </label>
      </div>
      <label className="text-xs text-[var(--muted-foreground)]">Subtítulo (opcional)
        <input name="subtitle" maxLength={200} defaultValue={draft.subtitle} placeholder="Si llegamos a 15 grupos hay premio. Llevamos 1/15" className={field} />
      </label>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-xs text-[var(--muted-foreground)]">Empieza (hora de España) — el temporizador cuenta hasta aquí
          <input type="datetime-local" name="startsAt" required defaultValue={draft.startsAt} className={field} />
        </label>
        <label className="text-xs text-[var(--muted-foreground)]">Termina (opcional; sin fecha sigue visible)
          <input type="datetime-local" name="endsAt" defaultValue={draft.endsAt} className={field} />
        </label>
      </div>
      <div className="grid sm:grid-cols-[1fr_2fr] gap-3">
        <label className="text-xs text-[var(--muted-foreground)]">Texto del botón
          <input name="ctaLabel" maxLength={30} defaultValue={draft.ctaLabel} placeholder="Apuntarme" className={field} />
        </label>
        <label className="text-xs text-[var(--muted-foreground)]">Enlace del botón (/parties/… o https://…)
          <input name="href" required maxLength={300} defaultValue={draft.href} placeholder="/parties/xxxx" className={field} />
        </label>
      </div>
      <ImageUploader name="image" max={1} aspect="cover" label="Imagen (portada)" hint={draft.imageUrl ? "Ya tiene imagen; sube otra solo si quieres cambiarla." : "Vertical o cuadrada, máx. 5 MB"} />
      {state.error && <p role="alert" className="text-sm text-red-400">{state.error}</p>}
      {state.success && <p role="status" className="text-sm text-[var(--accent)]">{state.success}</p>}
      <div className="flex gap-2">
        <button disabled={pending} className="hero-cta disabled:opacity-60">{pending ? "Guardando…" : draft.id ? "Guardar cambios" : "Crear destacado"}</button>
        {draft.id && <a href="?" className="hero-ghost">Cancelar</a>}
      </div>
    </form>
  );
}
