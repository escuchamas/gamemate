"use client";

import { useEffect, useState } from "react";
import { PartyPopper, X, Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";

const KEY = "gm_profile_complete_seen";
const AUTO_CLOSE_MS = 12000;

// Aviso pequeño, una sola vez por navegador, al tener el perfil completo (4/4).
export function ProfileCompleteToast({ total }: { total: number }) {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(KEY)) return;
      localStorage.setItem(KEY, String(Date.now()));
    } catch { return; }
    const show = setTimeout(() => setOpen(true), 600);
    return () => clearTimeout(show);
  }, []);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(close, AUTO_CLOSE_MS);
    return () => clearTimeout(t);
  }, [open]);

  function close() {
    setLeaving(true);
    setTimeout(() => setOpen(false), 250);
  }

  if (!open) return null;
  return (
    <div role="status" aria-live="polite" className={`pct-toast${leaving ? " pct-toast--out" : ""}`}>
      <div className="pct-icon" aria-hidden><PartyPopper className="w-5 h-5" /></div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-semibold text-white">¡Enhorabuena! Perfil completo</p>
          <button type="button" onClick={close} aria-label="Cerrar" className="pct-close"><X className="w-4 h-4" /></button>
        </div>
        <div className="pct-bar" aria-hidden><span /></div>
        <p className="text-xs text-[var(--muted-foreground)]">{total}/{total} hechos. Ya te pueden encontrar: ¿montas tu primera party?</p>
        <Link href="/parties/new" onClick={close} className="pct-cta"><Plus className="w-3.5 h-3.5" aria-hidden /> Crear party</Link>
      </div>
    </div>
  );
}
