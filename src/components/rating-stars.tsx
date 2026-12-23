// Valoración al estilo Google Maps: «4,6 ★★★★☆ (12)». Las estrellas se rellenan en parte según la nota.
export function RatingStars({ value, count, size = "md", className = "" }: { value: number; count: number; size?: "sm" | "md"; className?: string }) {
  const txt = size === "sm" ? "text-xs" : "text-sm";
  const star = size === "sm" ? "text-[13px]" : "text-[15px]";
  if (count <= 0) return <span className={`${txt} text-[var(--muted-foreground)] ${className}`}>Sin valoraciones</span>;
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  const label = `${value.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} de 5 estrellas, ${count} ${count === 1 ? "valoración" : "valoraciones"}`;
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap ${txt} ${className}`} aria-label={label} title={label}>
      <span className="font-semibold text-white">{value.toLocaleString("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
      <span className={`relative inline-block leading-none tracking-[1px] ${star}`} aria-hidden>
        <span className="text-white/20">★★★★★</span>
        <span className="absolute inset-0 overflow-hidden text-yellow-400" style={{ width: `${pct}%` }}>★★★★★</span>
      </span>
      <span className="text-[var(--muted-foreground)]" aria-hidden>({count})</span>
    </span>
  );
}
