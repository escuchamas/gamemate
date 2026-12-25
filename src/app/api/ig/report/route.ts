import { timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAccount, getComments, getMediaMetrics, getRecentMedia, IgError } from "@/lib/instagram";

// Informe de Instagram en JSON para el asistente que gestiona la cuenta desde el PC del dueño.
// Protegido con IG_REPORT_KEY (cabecera Authorization: Bearer …). Solo lectura: no publica ni responde.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(req: NextRequest): boolean {
  const key = process.env.IG_REPORT_KEY;
  if (!key || key.length < 24) return false;
  const expected = Buffer.from(`Bearer ${key}`);
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const limit = Math.min(Math.max(Number(req.nextUrl.searchParams.get("limit")) || 12, 1), 30);
  try {
    const [account, media] = await Promise.all([getAccount(), getRecentMedia(limit)]);
    const posts = await Promise.all(media.map(async (p) => {
      const [ins, comments] = await Promise.all([
        getMediaMetrics(p.id),
        (p.comments_count ?? 0) > 0 ? getComments(p.id).catch(() => []) : Promise.resolve([]),
      ]);
      return { ...p, metrics: ins.metrics, metricsError: ins.error, comments };
    }));
    return NextResponse.json({ generatedAt: new Date().toISOString(), account, posts });
  } catch (e) {
    return NextResponse.json({ error: e instanceof IgError ? e.message : "error" }, { status: 502 });
  }
}
