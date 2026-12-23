import type { ReactNode } from "react";

// Anillo de progreso alrededor del avatar con el número de nivel abajo a la derecha
export function LevelRing({ level, pct, size = 64, children, title }: { level: number; pct: number; size?: number; children: ReactNode; title?: string }) {
  const stroke = size >= 56 ? 4 : 3;
  const r = size / 2 - stroke / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="lvl-ring" style={{ width: size, height: size }} title={title ?? `Nivel ${level} · ${pct}% para el siguiente`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="lvl-ring-svg">
        <defs>
          <linearGradient id="lvlg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f97316" /><stop offset=".55" stopColor="#ec4899" /><stop offset="1" stopColor="#8b5cf6" /></linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#lvlg)" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={`${(c * Math.max(pct, 3)) / 100} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <span className="lvl-ring-in" style={{ inset: stroke + 2 }}>{children}</span>
      <span className="lvl-ring-n" aria-label={`Nivel ${level}`}>{level}</span>
    </span>
  );
}

// Chip pequeño «Nv 3» para listas
export function LevelChip({ level }: { level: number }) {
  return <span className="lvl-chip" title={`Nivel ${level}`}>Nv {level}</span>;
}
