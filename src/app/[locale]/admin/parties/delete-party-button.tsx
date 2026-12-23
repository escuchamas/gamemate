"use client";

import { useState, useTransition } from "react";
import { closePartyAdminAction, deletePartyAdminAction } from "@/actions/admin";

// Cerrar o borrar una party exige escribir el motivo: queda en el registro que revisa el dueño
export function PartyModActions({ partyId, partyName, canClose }: { partyId: string; partyName: string; canClose: boolean }) {
  const [mode, setMode] = useState<null | "close" | "delete">(null);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!mode) {
    return (
      <div className="flex flex-col items-end gap-2">
        {canClose && <button type="button" onClick={() => setMode("close")} className="text-xs text-amber-400 hover:text-amber-300">Cerrar</button>}
        <button type="button" onClick={() => setMode("delete")} className="text-xs text-red-400 hover:text-red-300">Eliminar</button>
        {msg && <p className="text-[11px] text-[var(--accent)]" role="status">{msg}</p>}
      </div>
    );
  }

  const submit = () => start(async () => {
    const fn = mode === "delete" ? deletePartyAdminAction : closePartyAdminAction;
    const r = await fn(partyId, reason);
    if (r.error) { setMsg(r.error); return; }
    setMsg(r.success ?? null); setMode(null); setReason("");
  });

  return (
    <div className="flex flex-col gap-2 w-64 p-3 rounded-lg bg-red-500/5 border border-red-500/20">
      <p className="text-xs text-white">{mode === "delete" ? "Eliminar" : "Cerrar"} «{partyName}»</p>
      <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={1000} placeholder="Motivo (obligatorio). Lo verá el dueño en el registro."
        className="px-2 py-1.5 rounded text-xs bg-[var(--muted)] border border-[var(--card-border)] text-white placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-1 focus:ring-red-500 resize-none" />
      {msg && <p className="text-[11px] text-red-300" role="alert">{msg}</p>}
      <div className="flex gap-3">
        <button type="button" onClick={submit} disabled={pending || reason.trim().length < 10} className="text-xs font-medium text-red-400 hover:text-red-300 disabled:opacity-40">
          {pending ? "Guardando…" : mode === "delete" ? "Confirmar borrado" : "Confirmar cierre"}
        </button>
        <button type="button" onClick={() => { setMode(null); setReason(""); setMsg(null); }} className="text-xs text-[var(--muted-foreground)] hover:text-white">Cancelar</button>
      </div>
    </div>
  );
}
