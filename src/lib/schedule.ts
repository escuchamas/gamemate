// Quedadas semanales: día (0 = domingo … 6 = sábado) + hora "HH:MM", siempre en hora de España.
// Sin dependencias: Intl hace la conversión de zona horaria (incluido el cambio de hora).

export const TZ = "Europe/Madrid";
export const WEEKDAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"] as const;
// Orden para mostrar en el asistente: de lunes a domingo
export const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;
/** Cuánto dura una sesión a efectos de «en marcha ahora». */
export const SESSION_HOURS = 3;

export function madridParts(d: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", weekday: "short", hourCycle: "h23",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { y: +get("year"), m: +get("month"), d: +get("day"), h: +get("hour"), min: +get("minute"), wd };
}

/** Minutos que España va por delante de UTC en ese instante (60 o 120). */
function madridOffsetMin(d: Date): number {
  const p = madridParts(d);
  return Math.round((Date.UTC(p.y, p.m - 1, p.d, p.h, p.min) - Math.floor(d.getTime() / 60000) * 60000) / 60000);
}

/** Instante UTC de una hora de pared en Madrid. */
export function fromMadrid(y: number, m: number, d: number, h: number, min: number): Date {
  const guess = new Date(Date.UTC(y, m - 1, d, h, min));
  const off = madridOffsetMin(guess);
  const first = new Date(guess.getTime() - off * 60000);
  const off2 = madridOffsetMin(first);
  return off2 === off ? first : new Date(guess.getTime() - off2 * 60000);
}

export function isValidSchedule(day: number | null | undefined, time: string | null | undefined): day is number {
  return typeof day === "number" && day >= 0 && day <= 6 && !!time && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
}

/** Inicio de la sesión en curso (si empezó hace menos de SESSION_HOURS) o de la próxima. */
export function nextSession(day: number, time: string, now = new Date()): { start: Date; live: boolean } {
  const [hh, mm] = time.split(":").map(Number);
  const p = madridParts(now);
  for (let ahead = -1; ahead <= 7; ahead++) {
    // Fecha de pared en Madrid desplazada «ahead» días (Date.UTC normaliza el desbordamiento de mes)
    const base = new Date(Date.UTC(p.y, p.m - 1, p.d + ahead));
    if (base.getUTCDay() !== day) continue;
    const start = fromMadrid(base.getUTCFullYear(), base.getUTCMonth() + 1, base.getUTCDate(), hh, mm);
    const end = start.getTime() + SESSION_HOURS * 3600e3;
    if (end <= now.getTime()) continue;
    return { start, live: start.getTime() <= now.getTime() };
  }
  // No debería llegar aquí; por si acaso, una semana después
  return { start: new Date(now.getTime() + 7 * 864e5), live: false };
}

/** «Jueves 22:00» */
export function scheduleLabel(day: number, time: string): string {
  return `${WEEKDAYS[day]} ${time}`;
}

/** «hoy a las 22:00», «mañana», «en 3 días», «¡en marcha!» */
export function relativeSession(day: number, time: string, now = new Date()): string {
  const { start, live } = nextSession(day, time, now);
  if (live) return "¡En marcha ahora!";
  const a = madridParts(now), b = madridParts(start);
  const days = Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 864e5);
  if (days === 0) {
    const mins = Math.round((start.getTime() - now.getTime()) / 60000);
    return mins < 60 ? `Empieza en ${mins} min` : `Hoy a las ${time}`;
  }
  if (days === 1) return `Mañana a las ${time}`;
  return `En ${days} días`;
}

/** Enlace de Google Calendar con evento semanal (2 h). */
export function googleCalendarUrl(opts: { title: string; details: string; day: number; time: string }): string {
  const { start } = nextSession(opts.day, opts.time);
  const end = new Date(start.getTime() + 2 * 3600e3);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: opts.title,
    details: opts.details,
    dates: `${fmt(start)}/${fmt(end)}`,
    ctz: TZ,
    recur: "RRULE:FREQ=WEEKLY",
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

/** Para <input type="datetime-local">: «2026-12-31T22:00» en hora de España */
export function toMadridInput(d: Date): string {
  const p = madridParts(d);
  const z = (n: number) => String(n).padStart(2, "0");
  return `${p.y}-${z(p.m)}-${z(p.d)}T${z(p.h)}:${z(p.min)}`;
}

/** Últimas `n` fechas (AAAA-MM-DD, hora de España) en que tocaba la sesión semanal, empezando por hoy si toca hoy. */
export function recentSessionDates(day: number, n = 4, now = new Date()): string[] {
  const out: string[] = [];
  const z = (x: number) => String(x).padStart(2, "0");
  for (let i = 0; out.length < n && i < 7 * n + 7; i++) {
    const p = madridParts(new Date(now.getTime() - i * 86_400_000));
    if (p.wd === day) out.push(`${p.y}-${z(p.m)}-${z(p.d)}`);
  }
  return out;
}
