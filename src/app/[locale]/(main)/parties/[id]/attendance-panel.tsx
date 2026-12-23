"use client";

import { useActionState, useState } from "react";
import { saveAttendanceAction, type AttendanceResult } from "@/actions/attendance";

type Member = { id: string; name: string };

// Solo lo ve el dueño en parties semanales: marca quién estuvo en cada sesión y les da la experiencia
export function AttendancePanel({ partyId, dates, members, byDate, xp }: { partyId: string; dates: string[]; members: Member[]; byDate: Record<string, string[]>; xp: number }) {
  const [date, setDate] = useState(dates[0]);
  const [state, action, pending] = useActionState<AttendanceResult, FormData>(saveAttendanceAction.bind(null, partyId), {});
  const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
  return (
    <details className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
      <summary className="cursor-pointer text-sm font-semibold text-amber-200">Dar experiencia por asistencia (solo tú)</summary>
      <form action={action} className="mt-3 flex flex-col gap-3">
        <label className="text-xs text-[var(--muted-foreground)]">Sesión
          <select name="date" value={date} onChange={(e) => setDate(e.target.value)} className="ml-2 rounded-lg border border-[var(--card-border)] bg-[var(--muted)] px-2 py-1 text-sm text-white">
            {dates.map((d) => <option key={d} value={d}>{fmt(d)}</option>)}
          </select>
        </label>
        <fieldset key={date} className="grid sm:grid-cols-2 gap-1.5">
          <legend className="text-xs text-[var(--muted-foreground)] mb-1">Marca a quien estuvo en la sala ese día (+{xp} XP cada uno)</legend>
          {members.map((m) => (
            <label key={m.id} className="flex items-center gap-2 rounded-lg bg-[var(--muted)] px-2.5 py-1.5 text-sm text-white">
              <input type="checkbox" name="u" value={m.id} defaultChecked={byDate[date]?.includes(m.id)} className="accent-orange-500" /> {m.name}
            </label>
          ))}
        </fieldset>
        <div className="flex items-center gap-3">
          <button disabled={pending} className="text-xs px-3 py-1.5 rounded-lg bg-[var(--primary)] text-white disabled:opacity-60">{pending ? "Guardando…" : "Guardar asistencia"}</button>
          {state.error && <p role="alert" className="text-xs text-red-400">{state.error}</p>}
          {state.success && <p role="status" className="text-xs text-[var(--accent)]">{state.success}</p>}
        </div>
        <p className="text-[11px] text-[var(--muted-foreground)]">Desmarcar a alguien le retira esa experiencia (para corregir errores). Queda en el Registro.</p>
      </form>
    </details>
  );
}
