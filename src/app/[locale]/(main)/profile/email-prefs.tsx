"use client";

import { useState, useTransition } from "react";
import { setEmailPrefAction, type EmailPref } from "@/actions/email-prefs";

const ITEMS: { key: EmailPref; title: string; desc: string }[] = [
  { key: "dm", title: "Mensajes privados", desc: "Cuando alguien te escribe. Como mucho un correo al día, aunque te escriban más." },
  { key: "parties", title: "Parties", desc: "Solicitudes para entrar en tus parties, confirmar que jugasteis y experiencia por asistir a eventos." },
  { key: "news", title: "Novedades y recordatorios", desc: "Bienvenida, resúmenes de lo que pasa en GameMate y algún aviso si llevas tiempo sin entrar." },
];

export function EmailPrefs({ initial }: { initial: Record<EmailPref, boolean> }) {
  const [prefs, setPrefs] = useState(initial);
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState<string | null>(null);

  const toggle = (key: EmailPref) => {
    const on = !prefs[key];
    setPrefs((p) => ({ ...p, [key]: on }));
    start(async () => {
      const r = await setEmailPrefAction(key, on);
      if (!r.ok) setPrefs((p) => ({ ...p, [key]: !on }));
      setSaved(r.ok ? "Guardado" : "No se ha podido guardar");
    });
  };

  return (
    <div className="rounded-xl bg-[var(--card)] border border-[var(--card-border)] p-5 flex flex-col gap-4">
      <div>
        <h2 className="font-semibold text-white">Correos que quieres recibir</h2>
        <p className="text-xs text-[var(--muted-foreground)] mt-1">Los avisos dentro de la web (la campana) llegan siempre. Aquí eliges cuáles te llegan también al correo.</p>
      </div>
      <ul className="flex flex-col gap-2">
        {ITEMS.map((it) => {
          const on = prefs[it.key];
          return (
            <li key={it.key}>
              <button type="button" role="switch" aria-checked={on} onClick={() => toggle(it.key)}
                className={`w-full flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${on ? "border-[var(--accent)]/50 bg-[var(--accent)]/10" : "border-[var(--card-border)] bg-[var(--muted)]"}`}>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-white">{it.title}</span>
                  <span className="block text-xs text-[var(--muted-foreground)] mt-0.5">{it.desc}</span>
                </span>
                <span className={`w-11 h-6 rounded-full relative flex-shrink-0 transition-colors ${on ? "bg-[var(--accent)]" : "bg-[var(--card-border)]"}`} aria-hidden>
                  <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-[var(--muted-foreground)]">
        Siempre te llegarán los de tu cuenta y de moderación (verificación, contraseña, sanciones y su réplica): son necesarios para que nadie te sancione sin que te enteres.
        {saved && !pending && <span className="ml-2 text-[var(--accent)]" role="status">{saved}</span>}
      </p>
    </div>
  );
}
