import { createHmac, timingSafeEqual } from "crypto";
import { Resend } from "resend";
import { prisma } from "@/lib/prisma";
import { SITE_URL } from "@/lib/seo";

// Emails automáticos. Los transaccionales (verificación, reset de contraseña…) siguen en src/actions.
//
// Flujo por usuario (como mucho 3 emails en 3 semanas):
//   flow1  día 0   → bienvenida (cuenta nueva) o "vuelve" (cuenta antigua)
//   flow2  día 7   → recordatorio, solo si le falta perfil o no se ha unido a ninguna party
//   flow3  día 14+ → novedades (servidores y parties)
// Después: "monthly" (novedades, máx. 1 cada 30 días) solo si ha abierto alguno de sus
// últimos emails o ha vuelto a la web desde entonces. Si no, no se le envía nada más…
// …salvo "reactivation": un único email tras 3 meses sin entrar (uno por cada racha de inactividad).

export const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "fernandomcq123@gmail.com";
export const DEMO_EMAIL_DOMAIN = "@gamemate-demo.fake";
const FROM = process.env.EMAIL_FROM ?? "GameMate <noreply@gamemate.es>";

export type EmailType = "flow1" | "flow2" | "flow3" | "monthly" | "reactivation" | "admin_report" | "party_request" | "moderation";
export type EmailTemplate = "welcome" | "comeback" | "nudge" | "highlights" | "admin_report" | "join_request" | "ban" | "appeal_result" | "notice" | "dm";

// ─── Baja ─────────────────────────────────────────────────────────────────────

function sign(userId: string): string {
  return createHmac("sha256", process.env.AUTH_SECRET ?? "")
    .update(`unsubscribe:${userId}`)
    .digest("base64url");
}

export function verifyUnsubscribeToken(userId: string, token: string): boolean {
  const expected = Buffer.from(sign(userId));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Tipo de correo del que se da de baja el enlace: novedades (por defecto), mensajes o parties */
export type MailCategory = "news" | "dm" | "parties";
export function unsubscribeUrl(userId: string, c: MailCategory = "news"): string {
  return `${SITE_URL}/api/email/unsubscribe?u=${encodeURIComponent(userId)}&t=${sign(userId)}${c === "news" ? "" : `&c=${c}`}`;
}

// ─── Plantilla ────────────────────────────────────────────────────────────────

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function button(href: string, label: string): string {
  return `<a href="${href}" style="display:inline-block;background:#ea580c;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px">${label}</a>`;
}

function layout(body: string, userId?: string, _c: MailCategory = "news"): string {
  // El pie lleva a la configuración de correos del perfil (no a una baja directa).
  // La baja en un clic de Gmail/Outlook sigue en la cabecera List-Unsubscribe (ver send()).
  const footer = userId
    ? `<p style="margin:24px 0 0;color:#6b7280;font-size:12px;line-height:1.5">Recibes este email porque tienes cuenta en GameMate. ¿Demasiado spam de habilidades?<br><a href="${SITE_URL}/es/profile?tab=correos" style="color:#9ca3af">Elegir qué correos recibo</a></p>`
    : "";
  return `<!doctype html><html lang="es"><body style="margin:0;padding:24px;background:#0b0b0f">
<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:520px;margin:0 auto;padding:28px;background:#0f0f13;color:#e8e8f0;border-radius:12px;border:1px solid #1f1f2a">
  <p style="margin:0 0 20px;font-size:20px;font-weight:700;color:#fff">🎮 GameMate</p>
  ${body}
  ${footer}
</div></body></html>`;
}

const p = (text: string) => `<p style="margin:0 0 14px;line-height:1.6;font-size:15px">${text}</p>`;
const h1 = (text: string) => `<h1 style="margin:0 0 16px;font-size:22px;color:#fff">${text}</h1>`;
const ul = (items: string[]) =>
  `<ul style="margin:0 0 18px;padding-left:20px;line-height:1.8;font-size:15px">${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
const cta = (href: string, label: string) => `<p style="margin:0 0 8px">${button(href, label)}</p>`;

// ─── Envío ────────────────────────────────────────────────────────────────────

let resendClient: Resend | null = null;
export function resend(): Resend {
  resendClient ??= new Resend(process.env.RESEND_API_KEY);
  return resendClient;
}

async function send(opts: {
  to: string;
  subject: string;
  html: string;
  userId?: string;
  type: EmailType;
  template: EmailTemplate;
  category?: MailCategory;
}) {
  const headers: Record<string, string> = {};
  if (opts.userId) {
    // Baja en un clic desde Gmail/Outlook (RFC 8058): solo de este tipo de correo
    headers["List-Unsubscribe"] = `<${unsubscribeUrl(opts.userId, opts.category)}>`;
    headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
  }
  // Modo prueba (scripts locales): asunto marcado y sin registrar el envío
  const test = process.env.EMAIL_TEST_MODE === "1";
  if (test && process.env.EMAIL_PREVIEW_DIR) {
    // Vista previa: guarda el HTML en vez de enviarlo
    const { writeFileSync } = await import("fs");
    writeFileSync(`${process.env.EMAIL_PREVIEW_DIR}/${opts.template}-${opts.type}-${Date.now()}.html`, `<!-- ${opts.subject} -->
${opts.html}`);
    return;
  }
  const { data, error } = await resend().emails.send({
    from: FROM,
    to: opts.to,
    subject: test ? `[PRUEBA] ${opts.subject}` : opts.subject,
    html: opts.html,
    headers,
    tags: [{ name: "type", value: opts.type }, { name: "template", value: opts.template }],
  });
  if (error) throw new Error(`Resend: ${error.message}`);
  if (test) return;
  await prisma.emailLog.create({
    data: { userId: opts.userId ?? null, type: opts.type, template: opts.template, resendId: data?.id ?? null },
  });
}

function firstName(name: string | null): string {
  return escapeHtml((name ?? "").trim().split(/\s+/)[0] || "jugador");
}

// ─── Emails a usuarios ────────────────────────────────────────────────────────

/**
 * Transaccional: alguien pide unirse a tu party. Va aunque el usuario se haya dado de baja de
 * los automáticos (es una acción sobre algo suyo), pero sin enlace de baja de marketing.
 */
export async function sendJoinRequestEmail(
  to: { id: string; email: string; name: string | null },
  opts: { requesterName: string | null; partyId: string; partyName: string; message?: string | null; weekly?: string | null }
) {
  const who = escapeHtml(opts.requesterName?.trim() || "Alguien");
  const party = escapeHtml(opts.partyName);
  const html = layout(
    `${h1(`${who} quiere unirse a tu party`)}
    ${p(`Hola, ${firstName(to.name)}. <strong>${who}</strong> ha pedido entrar en <strong>${party}</strong>${opts.weekly ? ` (${escapeHtml(opts.weekly)})` : ""}.`)}
    ${opts.message ? p(`<span style="color:#9ca3af">Su mensaje:</span><br>«${escapeHtml(opts.message)}»`) : ""}
    ${p("Si nadie responde, la gente piensa que la party está abandonada. Acepta o rechaza en un clic:")}
    ${cta(`${SITE_URL}/es/parties/${opts.partyId}`, "Ver la solicitud")}`
  );
  await send({ to: to.email, subject: `${opts.requesterName?.trim() || "Alguien"} quiere unirse a «${opts.partyName}»`, html, type: "party_request", template: "join_request" });
}

/** Transaccional: cuenta suspendida, con motivo y enlace para dar su versión (réplica). */
export async function sendBanEmail(to: { email: string; name: string | null }, opts: { reason: string; appealUrl: string }) {
  const html = layout(
    `${h1("Tu cuenta está suspendida")}
    ${p(`Hola, ${firstName(to.name)}. Hemos suspendido tu cuenta de GameMate por este motivo:`)}
    ${p(`<span style="display:block;padding:12px 14px;border-left:3px solid #ea580c;background:#1c1c2e;border-radius:6px">${escapeHtml(opts.reason)}</span>`)}
    ${p("Si crees que es un error o quieres contar tu versión, tienes derecho a réplica. Lo revisa una persona, no un robot:")}
    ${cta(opts.appealUrl, "Dar mi versión")}
    ${p('<span style="color:#9ca3af;font-size:13px">El enlace funciona durante 30 días. Respondemos en 48-72 horas.</span>')}`
  );
  await send({ to: to.email, subject: "Tu cuenta de GameMate está suspendida", html, type: "moderation", template: "ban" });
}

/** Transaccional: resultado de la réplica. */
export async function sendAppealResultEmail(to: { email: string; name: string | null }, opts: { accepted: boolean; note?: string | null }) {
  const html = layout(
    `${h1(opts.accepted ? "Hemos levantado la suspensión" : "Hemos revisado tu réplica")}
    ${p(`Hola, ${firstName(to.name)}. ${opts.accepted ? "Tras revisar tu caso, tu cuenta vuelve a estar activa. Gracias por explicarte." : "Tras revisar tu caso, la suspensión se mantiene."}`)}
    ${opts.note ? p(`<span style="color:#9ca3af">Nota del equipo:</span><br>${escapeHtml(opts.note)}`) : ""}
    ${opts.accepted ? cta(`${SITE_URL}/es/login`, "Entrar en GameMate") : ""}`
  );
  await send({ to: to.email, subject: opts.accepted ? "Tu cuenta de GameMate vuelve a estar activa" : "Respuesta a tu réplica en GameMate", html, type: "moderation", template: "appeal_result" });
}

/**
 * Aviso por correo a los interesados (moderación de una party, mensaje del equipo, party completada…).
 * kind "transactional": siempre (cuenta y moderación). kind "parties": solo si el usuario tiene activados los correos de parties.
 * Nunca a cuentas demo. Busca el correo en la base de datos: quien llama solo pasa ids.
 */
export async function sendNoticeEmails(
  userIds: string[],
  opts: { kind: "transactional" | "parties"; subject: string; title: string; paragraphs: string[]; cta?: { href: string; label: string } }
) {
  const users = await prisma.user.findMany({
    where: { id: { in: [...new Set(userIds)] }, banned: false, email: { not: { endsWith: DEMO_EMAIL_DOMAIN } }, ...(opts.kind === "parties" ? { emailParties: true } : {}) },
    select: { id: true, email: true, name: true },
  });
  await Promise.all(users.map((u) => {
    const html = layout(
      `${h1(escapeHtml(opts.title))}
      ${p(`Hola, ${firstName(u.name)}.`)}
      ${opts.paragraphs.map((t) => p(escapeHtml(t))).join("")}
      ${opts.cta ? cta(`${SITE_URL}/es${opts.cta.href}`, opts.cta.label) : ""}`,
      opts.kind === "parties" ? u.id : undefined,
      "parties"
    );
    return send({ to: u.email, subject: opts.subject, html, userId: opts.kind === "parties" ? u.id : undefined, type: "moderation", template: "notice", category: "parties" }).catch(() => {});
  }));
}

/**
 * Aviso de mensaje privado: como mucho UN correo cada 24 h por persona, escriba quien escriba
 * (se mira el registro de envíos). Respeta la baja de automáticos y no copia el texto del mensaje.
 */
export async function sendDmEmail(receiverId: string, senderName: string, senderId: string) {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [user, recent] = await Promise.all([
    prisma.user.findUnique({ where: { id: receiverId }, select: { id: true, email: true, name: true, banned: true, emailDm: true } }),
    prisma.emailLog.count({ where: { userId: receiverId, template: "dm", sentAt: { gte: since } } }),
  ]);
  if (!user || user.banned || !user.emailDm || recent > 0 || user.email.endsWith(DEMO_EMAIL_DOMAIN)) return;
  const who = escapeHtml(senderName);
  const html = layout(
    `${h1(`Tienes un mensaje de ${who}`)}
    ${p(`Hola, ${firstName(user.name)}. <strong>${who}</strong> te ha escrito en GameMate. Entra para leerlo y contestar.`)}
    ${cta(`${SITE_URL}/es/friends/${senderId}`, "Leer y contestar")}
    ${p('<span style="color:#9ca3af;font-size:13px">Te avisamos como mucho una vez al día, aunque te escriban más.</span>')}`,
    user.id,
    "dm"
  );
  await send({ to: user.email, subject: `${senderName} te ha escrito en GameMate`, html, userId: user.id, type: "moderation", template: "dm", category: "dm" });
}

type Recipient = { id: string; email: string; name: string | null };

export type Highlights = {
  newParties: number; // parties reales en los últimos 30 días
  newServers: number;
  topServers: { id: string; name: string; game: string }[];
};

function highlightsBlock(h: Highlights): string {
  const lines: string[] = [];
  if (h.newParties > 0) lines.push(`<strong>${h.newParties}</strong> parties nuevas este mes (más que diamantes en un chunk con suerte 💎)`);
  if (h.newServers > 0) lines.push(`<strong>${h.newServers}</strong> servidores nuevos en el tablón, recién crafteados`);
  const top = h.topServers.map(
    (s) => `<a href="${SITE_URL}/es/servers/${s.id}" style="color:#fb923c">${escapeHtml(s.name)}</a> <span style="color:#9ca3af">· ${escapeHtml(s.game)}</span>`
  );
  return (lines.length ? ul(lines) : "") + (top.length ? p("El top del tablón ahora mismo (los que van <em>fed</em> de votos):") + ul(top) : "");
}

export async function sendWelcomeEmail(user: Recipient) {
  const html = layout(
    `${h1(`¡Bienvenido a la party, ${firstName(user.name)}! 🎮`)}
    ${p("Acabas de spawnear en GameMate. Aquí se viene a encontrar gente <strong>de tu nivel</strong> para Minecraft, LoL y Project Zomboid: ni smurfs que te humillan, ni compañeros que confunden un creeper con una mascota.")}
    ${p("Tu misión de tutorial (dura menos que una partida de ARAM):")}
    ${ul([
      "<strong>Completa tu perfil gamer</strong> — juegos, horario y nivel. Es tu ward: sin él no te ve nadie.",
      "<strong>Únete a una party</strong> o crea la tuya con tus normas. Tú eres el shotcaller.",
      "<strong>Pásate por los servidores</strong> en español y vota a tus favoritos. Gratis, sin pay-to-win.",
    ])}
    ${p("GLHF 🫡")}
    ${cta(`${SITE_URL}/es/parties`, "Buscar mi primera party")}`,
    user.id
  );
  await send({ to: user.email, subject: "Has spawneado en GameMate 🎮 (tutorial incluido)", html, userId: user.id, type: "flow1", template: "welcome" });
}

/** Primer email para cuentas que ya existían antes de activar el flujo, y reactivación a los 3 meses. */
export async function sendComebackEmail(user: Recipient, h: Highlights, type: "flow1" | "reactivation") {
  const intro = type === "reactivation"
    ? "Llevas tanto tiempo AFK que ya íbamos a pedir remake. Tranqui, no te hemos reportado: tu cuenta sigue aquí y la comunidad sigue jugando. Esto es lo que te estás perdiendo:"
    : "Te registraste en GameMate hace tiempo y desde entonces esto ha subido de nivel más rápido que un granjero de XP. Esto es lo que te espera si vuelves:";
  const html = layout(
    `${h1(type === "reactivation" ? `${firstName(user.name)}, ¿sigues ahí? 👀` : `${firstName(user.name)}, el respawn ya está listo ⏳`)}
    ${p(intro)}
    ${highlightsBlock(h)}
    ${p("¿No ves una party a tu medida? Créala tú: eliges juego, nivel y normas. Nada de inteos, nada de ff al 15.")}
    ${cta(`${SITE_URL}/es/parties`, "Hacer respawn")}`,
    user.id
  );
  await send({
    to: user.email,
    subject: type === "reactivation" ? "Llevas AFK 3 meses… ¿pedimos remake? 🕹️" : "Tu respawn en GameMate está listo ⏳",
    html,
    userId: user.id,
    type,
    template: "comeback",
  });
}

/** Bienvenida justo al verificar la cuenta. Nunca lanza: si falla, el cron diario la reintenta. */
export async function trySendWelcome(userId: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true, emailOptOut: true, emailLogs: { where: { type: "flow1" }, select: { id: true }, take: 1 } },
    });
    if (!user || user.emailOptOut || user.emailLogs.length || user.email.endsWith(DEMO_EMAIL_DOMAIN)) return;
    await sendWelcomeEmail(user);
  } catch (e) {
    console.error("welcome email:", e);
  }
}

export async function sendNudgeEmail(user: Recipient & { hasProfile: boolean }) {
  const body = user.hasProfile
    ? p("Tienes el perfil listo pero sigues en la base comprando items desde hace una semana. Las parties no se unen solas: entra, elige una de tu juego y nivel, y sal a la grieta (o a la mina).")
    : p("Te falta completar tu <strong>perfil gamer</strong> (juegos, horario y nivel). Ahora mismo eres como un jungla que no gankea: existir, existes, pero nadie te ve.")
  const html = layout(
    `${h1(`${firstName(user.name)}, ¿jugamos o qué? 🎯`)}
    ${body}
    ${p("¿Nada te convence? Crea tu propia party: tú pones el nivel, las normas y cuánta gente entra. Si alguien tiltea, fuera.")}
    ${user.hasProfile ? cta(`${SITE_URL}/es/parties`, "Salir de la base") : cta(`${SITE_URL}/es/profile`, "Completar mi perfil")}`,
    user.id
  );
  await send({
    to: user.email,
    subject: user.hasProfile ? "Llevas una semana en la base comprando items 🛒" : "Eres un jungla que no gankea (todavía) 🌲",
    html,
    userId: user.id,
    type: "flow2",
    template: "nudge",
  });
}

export async function sendHighlightsEmail(user: Recipient, h: Highlights, type: "flow3" | "monthly") {
  const html = layout(
    `${h1("Parche de novedades de GameMate 📜")}
    ${p(`${firstName(user.name)}, aquí van las notas del parche (sin nerfeos, prometido):`)}
    ${highlightsBlock(h)}
    ${p("¿Tienes servidor o un grupo que necesita gente? Publícalo gratis y deja que te encuentren jugadores de tu elo… o de tu nivel de redstone.")}
    ${cta(`${SITE_URL}/es/servers`, "Ver servidores y parties")}`,
    user.id
  );
  await send({ to: user.email, subject: "Notas del parche: lo nuevo en GameMate 📜", html, userId: user.id, type, template: "highlights" });
}

// ─── Informe para el admin ────────────────────────────────────────────────────

export type AdminReport = {
  newUsers: { name: string | null; email: string; createdAt: Date }[];
  totalRealUsers: number;
  verifiedUsers: number;
  newRealParties: number;
  newServers: number;
  activeUsers7d: number;
  emailsSent: number;
  emailsOpened: number;
  optOuts: number;
};

export async function sendAdminReport(r: AdminReport) {
  const row = (k: string, v: string | number) =>
    `<tr><td style="padding:6px 0;color:#9ca3af">${k}</td><td style="padding:6px 0;text-align:right;font-weight:600;color:#fff">${v}</td></tr>`;
  const users = r.newUsers.length
    ? ul(r.newUsers.map((u) => `${escapeHtml(u.name ?? "—")} <span style="color:#9ca3af">· ${escapeHtml(u.email)}</span>`))
    : p('<span style="color:#9ca3af">Ningún registro nuevo esta semana.</span>');
  const html = layout(
    `${h1("Informe semanal")}
    <table style="width:100%;border-collapse:collapse;font-size:15px;margin:0 0 18px">
      ${row("Usuarios nuevos (7 días)", r.newUsers.length)}
      ${row("Usuarios activos (7 días)", r.activeUsers7d)}
      ${row("Usuarios reales en total", `${r.totalRealUsers} (${r.verifiedUsers} verificados)`)}
      ${row("Parties nuevas reales", r.newRealParties)}
      ${row("Servidores nuevos", r.newServers)}
      ${row("Emails a usuarios (7 días)", `${r.emailsSent} enviados · ${r.emailsOpened} abiertos`)}
      ${row("Bajas de emails (total)", r.optOuts)}
    </table>
    <p style="margin:0 0 8px;font-weight:600">Registros nuevos</p>
    ${users}
    ${cta(`${SITE_URL}/es/admin`, "Abrir el panel")}`
  );
  await send({ to: ADMIN_EMAIL, subject: `📊 GameMate — ${r.newUsers.length} registros nuevos esta semana`, html, type: "admin_report", template: "admin_report" });
}
