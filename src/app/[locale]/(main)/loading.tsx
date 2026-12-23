// Se muestra al instante al cambiar de página mientras llegan los datos: la navegación se siente inmediata
export default function Loading() {
  return (
    <div className="flex flex-col gap-4 animate-pulse" aria-busy="true" aria-label="Cargando">
      <div className="h-7 w-48 rounded-lg bg-[var(--muted)]" />
      <div className="h-32 rounded-2xl bg-[var(--card)] border border-[var(--card-border)]" />
      <div className="h-20 rounded-2xl bg-[var(--card)] border border-[var(--card-border)]" />
      <div className="h-20 rounded-2xl bg-[var(--card)] border border-[var(--card-border)]" />
    </div>
  );
}
