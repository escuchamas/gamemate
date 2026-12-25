import { timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAuthorizedCron } from "@/lib/cron";
import { getComments, getRecentMedia, IgError, privateReply, replyToComment } from "@/lib/instagram";

// Bot de planos: quien comenta «PLANO» en un reel de construcción recibe los planos por privado
// y una respuesta pública. La respuesta pública de @gamemate.es sirve de marca de «ya atendido»
// (así no hace falta base de datos). Lo llama un cron externo cada pocos minutos con IG_BOT_KEY.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const ME = "gamemate.es";
const WEB = "https://gamemate.es";
// Qué planos corresponden a cada publicación, según su descripción
const PLANES = [{ re: /villa/i, slug: "villa-moderna" }];
const PIDE = /\bplanos?\b/i;
const VENTANA_MS = 7 * 24 * 3600 * 1000;   // Meta solo deja responder por privado durante 7 días
const MAX_POR_LLAMADA = 15;

const dm = (slug: string) => `¡Aquí tienes tus planos! 🏡🎁
👉 ${WEB}/planos/${slug}

Paso a paso, con todos los bloques contados y el esquema para cargarla en el juego. Si la construyes, mándanos captura, que queremos verla 👀

Por cierto… ¿te molaría montar construcciones así con más gente? En enero abrimos servers de Minecraft por grupos reducidos, de 8 personas como mucho. Nada de desconocidos quemándote la villa 😅 Te apuntas gratis en la misma web.`;
const PUBLICAS = ["¡Enviado por privado! 📦", "¡Te los acabo de mandar por privado! 🏡", "Mira tus mensajes 👀📦", "¡Hecho! Revisa el privado 🎁"];
const publicaSinDm = (slug: string) => `¡Aquí los tienes! 👉 gamemate.es/planos/${slug} (el privado se nos ha atascado, perdona 😅)`;

function authorized(req: NextRequest): boolean {
  const key = process.env.IG_BOT_KEY;
  if (!key || key.length < 24) return false;
  const expected = Buffer.from(`Bearer ${key}`);
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export async function GET(req: NextRequest) {
  if (!authorized(req) && !isAuthorizedCron(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const dry = req.nextUrl.searchParams.get("dry") === "1";   // prueba: dice qué haría sin enviar nada
  const hechos: { comment: string; slug: string; dm: boolean; error?: string }[] = [];
  try {
    const media = (await getRecentMedia(15)).filter((m) => /PLANO/.test(m.caption ?? "") && (m.comments_count ?? 0) > 0);
    for (const m of media) {
      const plan = PLANES.find((p) => p.re.test(m.caption ?? ""));
      if (!plan) continue;
      for (const c of await getComments(m.id)) {
        if (hechos.length >= MAX_POR_LLAMADA) break;
        if (c.username === ME || !PIDE.test(c.text ?? "")) continue;
        if (c.replies?.data?.some((r) => r.username === ME)) continue;          // ya atendido
        if (Date.now() - new Date(c.timestamp).getTime() > VENTANA_MS) continue;
        if (dry) { hechos.push({ comment: c.id, slug: plan.slug, dm: false, error: "dry" }); continue; }
        let ok = true, error: string | undefined;
        try { await privateReply(c.id, dm(plan.slug)); } catch (e) { ok = false; error = e instanceof Error ? e.message : String(e); }
        await replyToComment(c.id, ok ? PUBLICAS[hechos.length % PUBLICAS.length] : publicaSinDm(plan.slug));
        hechos.push({ comment: c.id, slug: plan.slug, dm: ok, error });
      }
    }
    return NextResponse.json({ ok: true, revisados: media.length, hechos });
  } catch (e) {
    const msg = e instanceof IgError ? e.message : "Error inesperado";
    return NextResponse.json({ ok: false, error: msg, hechos }, { status: 502 });
  }
}
