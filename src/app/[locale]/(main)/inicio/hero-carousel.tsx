"use client";

import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { Avatar } from "@/components/ui/avatar";
import { CalendarClock, ArrowRight } from "lucide-react";

export type HeroSlide = {
  id: string; kicker: string; title: string; when: string | null; live: boolean;
  game: string; art: string | null; members: { id: string; name: string; image: string | null }[];
  filled: number; max: number; cta: string;
  href: string; // a dónde lleva el botón principal
  subtitle?: string | null;
  countdownTo?: string | null; // ISO: el temporizador cuenta hasta aquí
  featured?: boolean; // hueco reservado del admin
};

// «2 d 04:12:33» hasta la fecha; null si ya ha empezado
function useCountdown(iso?: string | null) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!iso) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [iso]);
  if (!iso || now === null) return null;
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return null;
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const z = (n: number) => String(n).padStart(2, "0");
  return { d, h: z(h), m: z(m), s: z(sec) };
}

function Countdown({ iso }: { iso?: string | null }) {
  const c = useCountdown(iso);
  if (!c) return null;
  return (
    <span className="hero-timer" role="timer" aria-label="Cuenta atrás">
      {c.d > 0 && <span><b>{c.d}</b>d</span>}<span><b>{c.h}</b>h</span><span><b>{c.m}</b>m</span><span><b>{c.s}</b>s</span>
    </span>
  );
}

// Recuadro grande de arriba: eventos y parties destacadas, pasan solas cada 7 s
export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (slides.length < 2 || paused) return;
    const t = setInterval(() => setI((n) => (n + 1) % slides.length), 7000);
    return () => clearInterval(t);
  }, [slides.length, paused]);
  const s = slides[i];

  return (
    <section className={`hero${s.featured ? " hero--featured" : ""}`} aria-roledescription="carrusel" aria-label="Eventos y parties destacadas"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {s.art && <img key={`bg-${s.id}`} src={s.art} alt="" aria-hidden className="hero-bg" />}
      <div className="hero-shade" aria-hidden />
      <div key={s.id} className="hero-body">
        <p className={`hero-kicker${s.live ? " hero-kicker--live" : ""}`}>{s.live ? "En marcha ahora" : s.kicker}</p>
        <h2 className="hero-title">{s.title}</h2>
        {s.subtitle && <p className="text-sm text-white/80 mt-1.5">{s.subtitle}</p>}
        <Countdown iso={s.live ? null : s.countdownTo} />
        <div className="hero-meta">
          {s.when && <span className="inline-flex items-center gap-1.5"><CalendarClock className="w-4 h-4" aria-hidden />{s.when}</span>}
          <span className="inline-flex items-center gap-2">
            {s.members.length > 0 && <span className="hero-avatars">{s.members.slice(0, 4).map((m) => <Avatar key={m.id} image={m.image} name={m.name} size="sm" />)}</span>}
            {s.max > 0 && `${s.filled}/${s.max} plazas`}
          </span>
        </div>
        <div className="flex flex-wrap gap-2 mt-5">
          <Link href={s.href as "/parties"} className="hero-cta">{s.cta}</Link>
          <Link href="/parties" className="hero-ghost">Ver parties <ArrowRight className="w-4 h-4" aria-hidden /></Link>
        </div>
      </div>
      {s.art && <img key={`card-${s.id}`} src={s.art} alt={s.game} className="hero-card" />}
      {slides.length > 1 && (
        <div className="hero-dots" role="tablist" aria-label="Elegir destacado">
          {slides.map((x, n) => (
            <button key={x.id} type="button" role="tab" aria-selected={n === i} aria-label={x.title} onClick={() => setI(n)} className={n === i ? "hero-dot hero-dot--on" : "hero-dot"} />
          ))}
        </div>
      )}
    </section>
  );
}
