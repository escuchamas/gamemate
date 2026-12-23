"use client";

import { useActionState, useState } from "react";
import { createFanGameAction } from "@/actions/fangames";
import { ImageUploader } from "@/components/fangames/image-uploader";
import {
  FAN_KINDS, FAN_GENRES, FAN_DEV_STATUS, FAN_PLATFORMS, FAN_LANGUAGES, FAN_LOOKING_FOR, FAN_ENGINES, FAN_FRANCHISES,
} from "@/lib/fangames";

const input = "w-full px-3 py-2.5 rounded-lg bg-[var(--muted)] border border-[var(--card-border)] text-sm text-white placeholder:text-[var(--muted-foreground)] focus:outline-none focus:ring-2 focus:ring-orange-500";

export function FanGameForm() {
  const [state, action, pending] = useActionState(createFanGameAction, {});
  const [kind, setKind] = useState<string>("FANGAME");
  const [desc, setDesc] = useState("");

  return (
    <form action={action} className="flex flex-col gap-6">
      {state?.error && (
        <div role="alert" className="rounded-lg bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">{state.error}</div>
      )}

      <Section title="Lo básico">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo de juego">
          {Object.entries(FAN_KINDS).map(([v, l]) => (
            <label key={v} className={`cursor-pointer rounded-xl border p-3 text-sm transition-colors ${kind === v ? "border-orange-500 bg-orange-600/15 text-white" : "border-[var(--card-border)] bg-[var(--muted)] text-[var(--muted-foreground)]"}`}>
              <input type="radio" name="kind" value={v} checked={kind === v} onChange={() => setKind(v)} className="sr-only" />
              <span className="font-semibold block text-white">{l}</span>
              {v === "FANGAME" ? "Basado en una saga que ya existe" : "Un juego con tu propio mundo"}
            </label>
          ))}
        </div>
        <Field label="Nombre del juego *">
          <input name="title" required minLength={2} maxLength={80} className={input} placeholder="Ej: Pokémon Eclipse Ámbar" />
        </Field>
        {kind === "FANGAME" && (
          <Field label="¿En qué saga se inspira? *">
            <input name="basedOn" required maxLength={60} list="fan-franchises" className={input} placeholder="Ej: Pokémon" />
            <datalist id="fan-franchises">{FAN_FRANCHISES.map((f) => <option key={f} value={f} />)}</datalist>
          </Field>
        )}
        <Field label="Frase corta *" hint="Lo que se lee en la tarjeta. Entre 10 y 140 caracteres.">
          <input name="tagline" required minLength={10} maxLength={140} className={input} placeholder="Ej: Una región nueva, 200 Pokémon y un Nuzlocke integrado" />
        </Field>
        <Field label="Descripción *" hint={`De qué va, cómo se juega y qué lo hace especial. Mínimo 150 caracteres (${desc.length}/5000).`}>
          <textarea name="description" required minLength={150} maxLength={5000} rows={8} value={desc} onChange={(e) => setDesc(e.target.value)} className={`${input} resize-y`} />
        </Field>
      </Section>

      <Section title="Detalles">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Género *">
            <select name="genre" required defaultValue="" className={input}>
              <option value="" disabled>Elige…</option>
              {Object.entries(FAN_GENRES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field label="Estado *">
            <select name="devStatus" required defaultValue="" className={input}>
              <option value="" disabled>Elige…</option>
              {Object.entries(FAN_DEV_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Motor" hint="Opcional.">
          <input name="engine" maxLength={40} list="fan-engines" className={input} placeholder="Ej: RPG Maker, Godot…" />
          <datalist id="fan-engines">{FAN_ENGINES.map((e) => <option key={e} value={e} />)}</datalist>
        </Field>
        <Checks name="platforms" label="Plataformas *" options={FAN_PLATFORMS} />
        <Checks name="languages" label="Idiomas *" options={FAN_LANGUAGES} defaults={["es"]} />
        <label className="flex items-center gap-2 cursor-pointer w-fit text-sm text-white">
          <input type="checkbox" name="multiplayer" value="true" className="w-4 h-4 accent-orange-500" /> Tiene multijugador
        </label>
        <Checks name="lookingFor" label="¿Buscas a alguien para el proyecto?" hint="Opcional. Sale como etiqueta en tu ficha." options={FAN_LOOKING_FOR} />
      </Section>

      <Section title="Imágenes">
        <ImageUploader name="coverUrl" max={1} aspect="cover" label="Portada *" hint="Horizontal (16:9), mínimo 1280×720. Máx. 5 MB." />
        <ImageUploader name="screenshots" max={5} aspect="shot" label="Capturas" hint="Hasta 5. Opcional, pero las fichas con capturas se ven mucho más." />
        <Field label="Tráiler" hint="Opcional. Enlace de YouTube.">
          <input name="trailerUrl" type="url" className={input} placeholder="https://www.youtube.com/watch?v=…" />
        </Field>
      </Section>

      <Section title="Dónde jugarlo" hint="Al menos uno de itch.io, Game Jolt, Steam o tu web. GameMate no aloja descargas: solo enlaza.">
        <Field label="itch.io"><input name="itchUrl" type="url" className={input} placeholder="https://tunombre.itch.io/tu-juego" /></Field>
        <Field label="Game Jolt"><input name="gamejoltUrl" type="url" className={input} placeholder="https://gamejolt.com/games/…" /></Field>
        <Field label="Steam"><input name="steamUrl" type="url" className={input} placeholder="https://store.steampowered.com/app/…" /></Field>
        <Field label="Web propia"><input name="websiteUrl" type="url" className={input} placeholder="https://…" /></Field>
        <Field label="Discord de la comunidad"><input name="discordUrl" type="url" className={input} placeholder="https://discord.gg/…" /></Field>
      </Section>

      <label className="flex items-start gap-2.5 cursor-pointer text-sm text-[var(--foreground)]">
        <input type="checkbox" name="rights" value="true" required className="w-4 h-4 mt-0.5 accent-orange-500" />
        <span>
          Confirmo que he hecho este juego (o formo parte del equipo), que los enlaces no llevan a copias piratas de juegos comerciales y que,
          si es un fangame, es gratuito y no vende nada basado en la saga original. Entiendo que retiraremos la ficha si el titular de los derechos lo pide.
        </span>
      </label>

      <div className="flex flex-col gap-2">
        <button type="submit" disabled={pending} className="px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-semibold text-sm transition-colors disabled:opacity-50 w-fit">
          {pending ? "Enviando…" : "Enviar a revisión"}
        </button>
        <p className="text-xs text-[var(--muted-foreground)]">Revisamos cada ficha a mano antes de publicarla. Te avisaremos en tus notificaciones.</p>
      </div>
    </form>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-xl bg-[var(--card)] border border-[var(--card-border)] p-5 flex flex-col gap-4">
      <legend className="sr-only">{title}</legend>
      <div>
        <h2 className="text-base font-semibold text-white">{title}</h2>
        {hint && <p className="text-xs text-[var(--muted-foreground)] mt-1">{hint}</p>}
      </div>
      {children}
    </fieldset>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-white">{label}</span>
      {hint && <span className="text-xs text-[var(--muted-foreground)]">{hint}</span>}
      {children}
    </label>
  );
}

function Checks({ name, label, hint, options, defaults = [] }: { name: string; label: string; hint?: string; options: Record<string, string>; defaults?: string[] }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-white">{label}</span>
      {hint && <span className="text-xs text-[var(--muted-foreground)]">{hint}</span>}
      <div className="flex flex-wrap gap-2">
        {Object.entries(options).map(([v, l]) => (
          <label key={v} className="cursor-pointer">
            <input type="checkbox" name={name} value={v} defaultChecked={defaults.includes(v)} className="peer sr-only" />
            <span className="inline-block px-3 py-1.5 rounded-full border text-xs border-[var(--card-border)] bg-[var(--muted)] text-[var(--muted-foreground)] peer-checked:border-orange-500 peer-checked:bg-orange-600/15 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-orange-500">
              {l}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
