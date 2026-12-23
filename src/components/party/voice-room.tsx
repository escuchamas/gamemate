"use client";

import { useEffect, useRef, useState } from "react";
import type { Room } from "livekit-client";
import { Headphones, Mic, MicOff, PhoneOff, Loader2, Volume2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";

type Person = { id: string; name: string; image: string | null; speaking: boolean; muted: boolean; me: boolean };

/** Minutos a solas antes de desconectar (el plan gratuito cuenta minutos por persona). */
const ALONE_LIMIT_MIN = 5;

// Sala de voz de una party. La librería de LiveKit solo se descarga al pulsar «Entrar».
export function VoiceRoom({ partyId }: { partyId: string }) {
  const [state, setState] = useState<"idle" | "connecting" | "connected">("idle");
  const [error, setError] = useState<string | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [micOn, setMicOn] = useState(true);
  const roomRef = useRef<Room | null>(null);
  const audioBox = useRef<HTMLDivElement>(null);
  const aloneSince = useRef<number | null>(null);

  useEffect(() => () => { roomRef.current?.disconnect(); }, []);

  async function join() {
    setError(null);
    setState("connecting");
    try {
      const res = await fetch("/api/voice/token", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ partyId }) });
      const data = (await res.json()) as { url?: string; token?: string; error?: string };
      if (!res.ok || !data.url || !data.token) throw new Error(data.error ?? "No se pudo entrar en la voz.");

      const lk = await import("livekit-client");
      const room = new lk.Room({ adaptiveStream: true, dynacast: true, audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      roomRef.current = room;

      const refresh = () => {
        const all = [room.localParticipant, ...room.remoteParticipants.values()];
        setPeople(all.map((p) => {
          let image: string | null = null;
          try { image = (JSON.parse(p.metadata || "{}") as { image?: string | null }).image ?? null; } catch { /* sin metadatos */ }
          return { id: p.identity, name: p.name || "Jugador", image, speaking: p.isSpeaking, muted: !p.isMicrophoneEnabled, me: p === room.localParticipant };
        }));
        aloneSince.current = room.remoteParticipants.size === 0 ? aloneSince.current ?? Date.now() : null;
      };

      room
        .on(lk.RoomEvent.TrackSubscribed, (track) => {
          if (track.kind === lk.Track.Kind.Audio) audioBox.current?.appendChild(track.attach());
        })
        .on(lk.RoomEvent.TrackUnsubscribed, (track) => { track.detach().forEach((el) => el.remove()); })
        .on(lk.RoomEvent.ParticipantConnected, refresh)
        .on(lk.RoomEvent.ParticipantDisconnected, refresh)
        .on(lk.RoomEvent.ActiveSpeakersChanged, refresh)
        .on(lk.RoomEvent.TrackMuted, refresh)
        .on(lk.RoomEvent.TrackUnmuted, refresh)
        .on(lk.RoomEvent.LocalTrackPublished, refresh)
        .on(lk.RoomEvent.Disconnected, () => {
          setState("idle"); setPeople([]); roomRef.current = null;
          if (audioBox.current) audioBox.current.innerHTML = "";
        });

      await room.connect(data.url, data.token);
      await room.startAudio();
      try {
        await room.localParticipant.setMicrophoneEnabled(true);
        setMicOn(true);
      } catch {
        setMicOn(false);
        setError("No hay permiso para el micrófono: escuchas, pero no te oyen. Actívalo en el candado de la barra de direcciones.");
      }
      refresh();
      setState("connected");
    } catch (e) {
      roomRef.current?.disconnect();
      roomRef.current = null;
      setState("idle");
      setError(e instanceof Error ? e.message : "No se pudo entrar en la voz.");
    }
  }

  // A solas demasiado tiempo → fuera (ahorra minutos del plan gratuito)
  useEffect(() => {
    if (state !== "connected") return;
    const t = setInterval(() => {
      if (aloneSince.current && Date.now() - aloneSince.current > ALONE_LIMIT_MIN * 60e3) {
        roomRef.current?.disconnect();
        setError(`Te hemos sacado de la voz tras ${ALONE_LIMIT_MIN} minutos a solas.`);
      }
    }, 30e3);
    return () => clearInterval(t);
  }, [state]);

  async function toggleMic() {
    const room = roomRef.current;
    if (!room) return;
    try {
      await room.localParticipant.setMicrophoneEnabled(!micOn);
      setMicOn(!micOn);
      setError(null);
    } catch {
      setError("No hay permiso para el micrófono.");
    }
  }

  return (
    <section className="voice-card" aria-label="Chat de voz">
      <div className="flex items-center gap-3">
        <span className={`voice-ico ${state === "connected" ? "voice-ico--on" : ""}`}><Headphones className="w-5 h-5" aria-hidden /></span>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-white leading-tight">Voz de la party <span className="voice-beta">beta</span></p>
          <p className="text-xs text-[var(--muted-foreground)]">
            {state === "connected" ? `${people.length} en la sala` : "Habla con tu grupo desde el navegador, sin instalar nada."}
          </p>
        </div>
        {state === "idle" && (
          <button type="button" onClick={join} className="voice-btn voice-btn--join"><Volume2 className="w-4 h-4" aria-hidden /> Entrar</button>
        )}
        {state === "connecting" && (
          <span className="voice-btn" aria-live="polite"><Loader2 className="w-4 h-4 animate-spin" aria-hidden /> Conectando…</span>
        )}
        {state === "connected" && (
          <div className="flex items-center gap-2">
            <button type="button" onClick={toggleMic} aria-pressed={!micOn} aria-label={micOn ? "Silenciar micrófono" : "Activar micrófono"} className={`voice-round ${micOn ? "" : "voice-round--off"}`}>
              {micOn ? <Mic className="w-5 h-5" aria-hidden /> : <MicOff className="w-5 h-5" aria-hidden />}
            </button>
            <button type="button" onClick={() => roomRef.current?.disconnect()} aria-label="Salir de la voz" className="voice-round voice-round--leave">
              <PhoneOff className="w-5 h-5" aria-hidden />
            </button>
          </div>
        )}
      </div>

      {state === "connected" && (
        <ul className="voice-people">
          {people.map((p) => (
            <li key={p.id} className={`voice-person ${p.speaking ? "voice-person--speaking" : ""}`}>
              <span className="relative">
                <Avatar image={p.image} name={p.name} size="md" />
                {p.muted && <span className="voice-muted" aria-label="Silenciado"><MicOff className="w-3 h-3" aria-hidden /></span>}
              </span>
              <span className="text-[11px] text-white truncate max-w-[4.5rem]">{p.me ? "Tú" : p.name}</span>
            </li>
          ))}
        </ul>
      )}

      {error && <p className="text-xs text-amber-300 mt-3" role="alert">{error}</p>}
      <div ref={audioBox} hidden />
    </section>
  );
}
