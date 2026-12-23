import { Check } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ProfileCompleteToast } from "./profile-complete-toast";

export type CompletionStep = { label: string; done: boolean; href?: string };

// Barra «Completa tu perfil 2/4 · Siguiente: …». Desaparece al completar todo.
export function ProfileCompletion({ steps }: { steps: CompletionStep[] }) {
  const done = steps.filter((s) => s.done).length;
  if (steps.length && done === steps.length) return <ProfileCompleteToast total={steps.length} />;
  const next = steps.find((s) => !s.done)!;
  const pct = Math.round((done / steps.length) * 100);

  return (
    <section aria-label="Completa tu perfil" className="rounded-xl border border-orange-500/30 bg-gradient-to-r from-orange-600/10 to-transparent p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-3">
            <p className="font-semibold text-white">Completa tu perfil</p>
            <p className="text-xs font-mono tracking-wider text-[var(--muted-foreground)]">{done}/{steps.length} HECHOS</p>
          </div>
          <div className="mt-2 h-2 rounded-full bg-[var(--muted)]" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={done}>
            <div className="h-2 rounded-full bg-orange-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-xs text-[var(--muted-foreground)]">Siguiente: {next.label}</p>
        </div>
        {next.href && (
          <Link href={next.href as "/profile"} className="px-3 py-2 rounded-lg text-xs font-semibold bg-orange-600/20 text-orange-300 hover:bg-orange-600/30 flex-shrink-0">
            Continuar
          </Link>
        )}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
        {steps.map((s) => (
          <li key={s.label} className={`flex items-center gap-1.5 text-xs ${s.done ? "text-[var(--accent)]" : "text-[var(--muted-foreground)]"}`}>
            <span className={`w-4 h-4 rounded-full flex items-center justify-center ${s.done ? "bg-[var(--accent)] text-black" : "border border-[var(--card-border)]"}`} aria-hidden>
              {s.done && <Check className="w-3 h-3" strokeWidth={3} />}
            </span>
            {s.label}<span className="sr-only">{s.done ? " (hecho)" : " (pendiente)"}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
