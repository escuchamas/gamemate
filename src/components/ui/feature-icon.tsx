import type { LucideIcon } from "lucide-react";

// Icono de las tarjetas de ventajas: trazo de Lucide dentro de un cuadro con el color de la marca.
const TONES = {
  orange: "bg-orange-500/12 text-orange-400 ring-orange-500/25",
  mint: "bg-[color-mix(in_srgb,var(--accent)_12%,transparent)] text-[var(--accent)] ring-[color-mix(in_srgb,var(--accent)_30%,transparent)]",
} as const;

export function FeatureIcon({ icon: Icon, tone = "orange" }: { icon: LucideIcon; tone?: keyof typeof TONES }) {
  return (
    <span className={`inline-flex w-11 h-11 items-center justify-center rounded-xl ring-1 ${TONES[tone]}`} aria-hidden>
      <Icon className="w-5 h-5" strokeWidth={2.2} />
    </span>
  );
}
