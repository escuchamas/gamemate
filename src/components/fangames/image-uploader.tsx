"use client";

import { useRef, useState } from "react";
import { ImagePlus, X, Loader2 } from "lucide-react";
import { cld } from "@/lib/fangames";

// Sube imágenes a Cloudinary (mismo preset que los avatares) y deja las URLs en
// campos ocultos del formulario. El servidor vuelve a comprobar que son nuestras.
async function upload(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("upload_preset", "gamemate_avatars");
  const res = await fetch("https://api.cloudinary.com/v1_1/dingonhnt/image/upload", { method: "POST", body: fd });
  if (!res.ok) throw new Error("upload");
  return (await res.json()).secure_url as string;
}

export function ImageUploader({ name, max, label, hint, aspect }: { name: string; max: number; label: string; hint: string; aspect: "cover" | "shot" }) {
  const [urls, setUrls] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function onFiles(files: FileList | null) {
    if (!files) return;
    setError(null);
    const list = Array.from(files).slice(0, max - urls.length);
    for (const f of list) {
      if (!f.type.startsWith("image/")) { setError("Solo se admiten imágenes"); return; }
      if (f.size > 5 * 1024 * 1024) { setError("Cada imagen puede pesar como mucho 5 MB"); return; }
    }
    setBusy(true);
    try {
      const done: string[] = [];
      for (const f of list) done.push(await upload(f));
      setUrls((u) => [...u, ...done].slice(0, max));
    } catch {
      setError("No se pudo subir la imagen. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  const thumb = aspect === "cover" ? "c_fill,w_480,h_270,f_auto,q_auto" : "c_fill,w_320,h_180,f_auto,q_auto";

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-white">{label}</span>
      <p className="text-xs text-[var(--muted-foreground)]">{hint}</p>
      <div className="flex flex-wrap gap-3 mt-1">
        {urls.map((u) => (
          <div key={u} className={`relative overflow-hidden rounded-lg border border-[var(--card-border)] ${aspect === "cover" ? "w-60 h-[135px]" : "w-40 h-[90px]"}`}>
            <img src={cld(u, thumb)} alt="" className="w-full h-full object-cover" />
            <input type="hidden" name={name} value={u} />
            <button type="button" onClick={() => setUrls((x) => x.filter((y) => y !== u))} aria-label="Quitar imagen"
              className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black">
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
        {urls.length < max && (
          <button type="button" onClick={() => input.current?.click()} disabled={busy}
            className={`flex flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-[var(--card-border)] text-[var(--muted-foreground)] hover:border-orange-500/60 hover:text-white transition-colors ${aspect === "cover" ? "w-60 h-[135px]" : "w-40 h-[90px]"}`}>
            {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImagePlus className="w-5 h-5" />}
            <span className="text-xs">{busy ? "Subiendo…" : "Subir imagen"}</span>
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple={max > 1} hidden onChange={(e) => onFiles(e.target.files)} />
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
