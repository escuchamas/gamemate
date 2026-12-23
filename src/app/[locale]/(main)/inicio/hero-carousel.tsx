"use client";

import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { Avatar } from "@/components/ui/avatar";
import { CalendarClock, ArrowRight } from "lucide-react";

export type HeroSlide = {
  id: string; kicker: string; title: string; when: string | null; live: boolean;
  game: string; art: string | null; members: { id: string; name: string; image: string | null }[];
  filled: number; max: number; cta: string;
};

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
    <section className="hero" aria-roledescription="carrusel" aria-label="Eventos y parties destacadas"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      {s.art && <img key={`bg-${s.id}`} src={s.art} alt="" aria-hidden className="hero-bg" />}
      <div className="hero-shade" aria-hidden />
      <div key={s.id} className="hero-body">
        <p className={`hero-kicker${s.live ? " hero-kicker--live" : ""}`}>{s.live ? "En marcha ahora" : s.kicker}</p>
        <h2 className="hero-title">{s.title}</h2>
        <div className="hero-meta">
          {s.when && <span className="inline-flex items-center gap-1.5"><CalendarClock className="w-4 h-4" aria-hidden />{s.when}</span>}
          <span className="inline-flex items-center gap-2">
            <span className="hero-avatars">{s.members.slice(0, 4).map((m) => <Avatar key={m.id} image={m.image} name={m.name} size="sm" />)}</span>
            {s.filled}/{s.max} plazas
          </span>
        </div>
        <div className="flex flex-wrap gap-2 mt-5">
          <Link href={`/parties/${s.id}`} className="hero-cta">{s.cta}</Link>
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
