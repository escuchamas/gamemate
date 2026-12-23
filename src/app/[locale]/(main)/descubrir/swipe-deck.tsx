"use client";

import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence, useMotionValue, useTransform, animate, type PanInfo } from "motion/react";
import { X, Check, Info, Undo2, Sparkles, Plus, Mic, MicOff, Sparkle } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Avatar } from "@/components/ui/avatar";
import { requestJoinPartyAction } from "@/actions/party";

export interface DeckParty {
  id: string;
  name: string;
  description: string | null;
  game: string;
  gameName: string;
  cover: string | null;
  skill: string;
  members: { id: string; name: string | null; image: string | null; voicePref: string | null; goal: string | null }[];
  memberCount: number;
  maxPlayers: number;
  reasons: string[];
  score: number;
}

type Notice = { tone: "ok" | "warn"; text: string; href?: string; cta?: string };

const SKIP_KEY = "gm_swipe_skip";
const SKIP_DAYS = 7;
const THRESHOLD = 110;

function readSkips(): Record<string, number> {
  try {
    const raw = JSON.parse(localStorage.getItem(SKIP_KEY) ?? "{}") as Record<string, number>;
    const min = Date.now() - SKIP_DAYS * 864e5;
    return Object.fromEntries(Object.entries(raw).filter(([, t]) => typeof t === "number" && t > min));
  } catch {
    return {};
  }
}
function writeSkips(s: Record<string, number>) {
  try { localStorage.setItem(SKIP_KEY, JSON.stringify(s)); } catch { /* modo privado */ }
}

export function SwipeDeck({ parties }: { parties: DeckParty[] }) {
  const [ready, setReady] = useState(false);
  const [queue, setQueue] = useState<DeckParty[]>(parties);
  const [lastPassed, setLastPassed] = useState<DeckParty | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [exitDir, setExitDir] = useState<1 | -1>(1);

  // Las que pasaste hace menos de una semana no vuelven a salir (se guarda solo en este dispositivo)
  useEffect(() => {
    const skips = readSkips();
    writeSkips(skips);
    setQueue(parties.filter((p) => !skips[p.id]));
    setReady(true);
  }, [parties]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), notice.href ? 7000 : 3500);
    return () => clearTimeout(t);
  }, [notice]);

  const decide = useCallback(async (dir: 1 | -1) => {
    const top = queue[0];
    if (!top) return;
    setExitDir(dir);
    setQueue((q) => q.slice(1));
    if (dir === -1) {
      writeSkips({ ...readSkips(), [top.id]: Date.now() });
      setLastPassed(top);
      return;
    }
    setLastPassed(null);
    const res = await requestJoinPartyAction(top.id);
    if (res.error?.startsWith("INCOMPLETE_PROFILE:")) {
      setNotice({ tone: "warn", text: `Para unirte, completa tu perfil de ${top.gameName}.`, href: `/parties/${top.id}`, cta: "Completar" });
    } else if (res.error === "AGE_REQUIRED") {
      setNotice({ tone: "warn", text: "Esta party pide edad. Indícala para unirte.", href: `/parties/${top.id}`, cta: "Abrir party" });
    } else if (res.error) {
      setNotice({ tone: "warn", text: res.error, href: `/parties/${top.id}`, cta: "Ver party" });
    } else {
      setNotice({ tone: "ok", text: `Solicitud enviada a «${top.name}». Te avisamos cuando te acepten.` });
    }
  }, [queue]);

  const undo = () => {
    if (!lastPassed) return;
    const s = readSkips(); delete s[lastPassed.id]; writeSkips(s);
    setExitDir(-1);
    setQueue((q) => [lastPassed, ...q]);
    setLastPassed(null);
  };

  const resetSkips = () => { writeSkips({}); setQueue(parties); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,select")) return;
      if (e.key === "ArrowRight") decide(1);
      if (e.key === "ArrowLeft") decide(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [decide]);

  if (!ready) return <div className="swd-stage"><div className="swd-card swd-skeleton" /></div>;

  return (
    <div className="flex flex-col gap-4">
      <div className="swd-stage" aria-live="polite">
        <AnimatePresence initial={false} custom={exitDir}>
          {queue.slice(0, 3).reverse().map((p) => {
            const depth = queue.indexOf(p);
            return depth === 0
              ? <TopCard key={p.id} party={p} onDecide={decide} />
              : (
                <motion.div
                  key={p.id}
                  className="swd-card swd-card--back"
                  initial={false}
                  animate={{ scale: 1 - depth * 0.05, y: depth * 14, filter: `brightness(${1 - depth * 0.3})` }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  aria-hidden
                >
                  <CardFace party={p} />
                </motion.div>
              );
          })}
        </AnimatePresence>

        {queue.length === 0 && (
          <motion.div className="swd-empty" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 22 }}>
            <span className="swd-empty-ico"><Sparkles className="w-7 h-7" aria-hidden /></span>
            <p className="text-white font-semibold text-lg">Has visto todas</p>
            <p className="text-sm text-[var(--muted-foreground)] max-w-[16rem]">Crea la tuya y deja que te encuentren a ti, o vuelve en un rato.</p>
            <div className="flex flex-col gap-2 w-full max-w-[15rem] mt-2">
              <Link href="/parties/new" className="swd-cta"><Plus className="w-4 h-4" aria-hidden /> Crear party</Link>
              {parties.length > 0 && <button type="button" onClick={resetSkips} className="swd-cta swd-cta--ghost">Volver a ver las que pasé</button>}
            </div>
          </motion.div>
        )}
      </div>

      {queue.length > 0 && (
        <div className="swd-actions">
          <RoundButton label="Deshacer" onClick={undo} disabled={!lastPassed} size="sm"><Undo2 className="w-5 h-5" /></RoundButton>
          <RoundButton label="Pasar" onClick={() => decide(-1)} tone="pass"><X className="w-8 h-8" strokeWidth={2.6} /></RoundButton>
          <RoundButton label="Me apunto" onClick={() => decide(1)} tone="like"><Check className="w-8 h-8" strokeWidth={2.8} /></RoundButton>
          <Link href={`/parties/${queue[0].id}`} aria-label="Ver detalles de la party" className="swd-round swd-round--sm"><Info className="w-5 h-5" aria-hidden /></Link>
        </div>
      )}

      <AnimatePresence>
        {notice && (
          <motion.div
            role="status"
            className={`swd-notice swd-notice--${notice.tone}`}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
          >
            <span className="flex-1">{notice.text}</span>
            {notice.href && <Link href={notice.href} className="swd-notice-cta">{notice.cta}</Link>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const EXIT = {
  exit: (dir: 1 | -1) => ({ x: dir * 520, rotate: dir * 22, opacity: 0, transition: { duration: 0.32, ease: [0.2, 0.7, 0.3, 1] as const } }),
};

function TopCard({ party, onDecide }: { party: DeckParty; onDecide: (d: 1 | -1) => void }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-14, 14]);
  const likeOpacity = useTransform(x, [30, THRESHOLD], [0, 1]);
  const passOpacity = useTransform(x, [-THRESHOLD, -30], [1, 0]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const goRight = info.offset.x > THRESHOLD || info.velocity.x > 600;
    const goLeft = info.offset.x < -THRESHOLD || info.velocity.x < -600;
    if (goRight) onDecide(1);
    else if (goLeft) onDecide(-1);
    else animate(x, 0, { type: "spring", stiffness: 500, damping: 30 });
  };

  return (
    <motion.div
      className="swd-card swd-card--top"
      style={{ x, rotate }}
      drag="x"
      dragSnapToOrigin={false}
      dragElastic={0.9}
      onDragEnd={onDragEnd}
      initial={{ scale: 0.95, y: 14, opacity: 0.8 }}
      animate={{ scale: 1, y: 0, opacity: 1 }}
      variants={EXIT}
      exit="exit"
      transition={{ type: "spring", stiffness: 320, damping: 28 }}
      whileDrag={{ cursor: "grabbing" }}
    >
      <motion.span className="swd-stamp swd-stamp--like" style={{ opacity: likeOpacity }} aria-hidden>ME APUNTO</motion.span>
      <motion.span className="swd-stamp swd-stamp--pass" style={{ opacity: passOpacity }} aria-hidden>PASO</motion.span>
      <CardFace party={party} />
    </motion.div>
  );
}

function CardFace({ party: p }: { party: DeckParty }) {
  const free = p.maxPlayers - p.memberCount;
  const voices = p.members.map((m) => m.voicePref).filter(Boolean);
  const voiceHint = voices.length === 0 ? null : voices.every((v) => v === "NO_VOICE") ? "sin voz" : voices.some((v) => v === "REQUIRED" || v === "PREFERRED") ? "con voz" : null;
  return (
    <>
      <div className="swd-cover">
        {p.cover ? <img src={p.cover} alt="" draggable={false} /> : <div className="swd-cover-fallback" />}
        <div className="swd-cover-shade" />
        <span className="swd-game">{p.gameName}</span>
        <h2 className="swd-title">{p.name}</h2>
      </div>
      <div className="swd-body">
        {p.reasons.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {p.reasons.map((r) => <li key={r} className="swd-reason"><Sparkle className="w-3 h-3" aria-hidden />{r}</li>)}
          </ul>
        )}
        {p.description && <p className="swd-desc">{p.description}</p>}
        <div className="swd-meta">
          <span className="swd-chip">{p.skill}</span>
          {voiceHint && <span className="swd-chip">{voiceHint === "sin voz" ? <MicOff className="w-3.5 h-3.5" aria-hidden /> : <Mic className="w-3.5 h-3.5" aria-hidden />}{voiceHint}</span>}
        </div>
        <div className="swd-foot">
          <div className="flex -space-x-2">
            {p.members.slice(0, 4).map((m) => <Avatar key={m.id} image={m.image} name={m.name} size="sm" className="ring-2 ring-[var(--card)]" />)}
          </div>
          <span className="text-xs text-[var(--muted-foreground)] flex-1 truncate">{p.members[0]?.name ?? "Alguien"}{p.memberCount > 1 ? ` y ${p.memberCount - 1} más` : ""}</span>
          <span className="swd-slots" aria-label={`${free} plazas libres`}>
            {Array.from({ length: Math.min(p.maxPlayers, 10) }, (_, i) => <i key={i} className={i < p.memberCount ? "on" : ""} />)}
            <b>{free === 1 ? "1 plaza" : `${free} plazas`}</b>
          </span>
        </div>
      </div>
    </>
  );
}

function RoundButton({ children, label, onClick, tone, size, disabled }: { children: React.ReactNode; label: string; onClick: () => void; tone?: "like" | "pass"; size?: "sm"; disabled?: boolean }) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`swd-round ${tone ? `swd-round--${tone}` : ""} ${size ? "swd-round--sm" : ""}`}
      whileHover={disabled ? undefined : { scale: 1.08, y: -2 }}
      whileTap={disabled ? undefined : { scale: 0.86 }}
      transition={{ type: "spring", stiffness: 500, damping: 18 }}
    >
      {children}
    </motion.button>
  );
}
