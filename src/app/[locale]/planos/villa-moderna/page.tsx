import { Link } from "@/i18n/navigation";
import { Footer } from "@/components/layout/footer";
import { PublicHeader } from "@/components/layout/public-header";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";
import { VILLA } from "./datos";

// Planos gratis de la villa moderna (los pide la gente comentando PLANO en Instagram/TikTok).
const BASE = "/planos/villa-moderna";

export const metadata: Metadata = {
  title: "Planos de una villa moderna en Minecraft: paso a paso gratis",
  description: `Instrucciones paso a paso para construir una villa moderna con piscina en Minecraft Java: ${VILLA.bloques.toLocaleString("es-ES")} bloques en 5 etapas y esquemas .litematic, .schem y .nbt. Gratis.`,
  alternates: localeAlternates("es", BASE, { esOnly: true }),
  openGraph: { images: [`${SITE_URL}${BASE}/portada.jpg`] },
};

const howTo = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  name: "Cómo construir una villa moderna en Minecraft",
  image: `${SITE_URL}${BASE}/portada.jpg`,
  totalTime: VILLA.isoTiempo,
  supply: VILLA.materiales.slice(0, 8).map((m) => ({ "@type": "HowToSupply", name: `${m.nombre} (${m.n})` })),
  step: VILLA.etapas.map((e, i) => ({ "@type": "HowToStep", position: i + 1, name: e })),
};

export default async function VillaModernaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const descargas = [
    { href: `${BASE}/villa-moderna.pdf`, t: "Manual paso a paso (PDF)", d: `${VILLA.paginas} páginas: 5 etapas y ${VILLA.pasos} mini-pasos con los bloques contados` },
    { href: `${BASE}/villa-moderna.litematic`, t: "Esquema .litematic", d: "Para Litematica (holograma para construir encima)" },
    { href: `${BASE}/villa-moderna.schem`, t: "Esquema .schem", d: "Para WorldEdit / FAWE" },
    { href: `${BASE}/villa-moderna.nbt`, t: "Estructura .nbt", d: "Para el bloque de estructuras vanilla" },
  ];
  return (
    <div className="home min-h-screen flex flex-col">
      <JsonLd data={howTo} />
      <PublicHeader />
      <main className="flex-1">
        <article className="home-section" style={{ paddingTop: 48, maxWidth: "52rem" }}>
          <p className="home-p" style={{ margin: 0, fontWeight: 700, color: "var(--primary, #f08a24)" }}>Planos gratis · Minecraft Java</p>
          <h1 className="home-h1" style={{ maxWidth: "22ch" }}>Villa moderna con piscina, paso a paso</h1>
          <p className="home-lead">
            Aquí tienes los planos de la villa del vídeo. El manual va por pasos, como las instrucciones de
            las cajas de construcción: en cada página ves qué bloques poner, cuántos y dónde. Si la construyes,
            mándanos captura, que queremos verla.
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${BASE}/portada.jpg`} alt="Villa moderna de Minecraft terminada, de noche, con la piscina iluminada" width={1080} height={1350}
            style={{ width: "100%", height: "auto", borderRadius: 20, marginTop: 24 }} />

          <ul className="home-p" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, listStyle: "none", padding: 0, marginTop: 24 }}>
            {[[VILLA.bloques.toLocaleString("es-ES"), "bloques"], [String(VILLA.pasos), "mini-pasos"], [VILLA.tiempo, "a mano"], [`${VILLA.tam[0]}×${VILLA.tam[2]}`, "de planta"]].map(([a, b]) => (
              <li key={b} style={{ background: "rgba(255,255,255,.06)", borderRadius: 14, padding: "14px 16px" }}>
                <b style={{ fontSize: "1.5rem", display: "block" }}>{a}</b>{b}
              </li>
            ))}
          </ul>

          <h2 className="home-h2" style={{ marginTop: 40, marginBottom: 16 }}>Descargas</h2>
          <div style={{ display: "grid", gap: 12 }}>
            {descargas.map((x) => (
              <a key={x.href} href={x.href} download className="home-btn" style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", textAlign: "left" }}>
                <span>{x.t}</span><small style={{ fontWeight: 400, opacity: 0.85 }}>{x.d}</small>
              </a>
            ))}
          </div>

          <h2 className="home-h2" style={{ marginTop: 40, marginBottom: 16 }}>Las 5 etapas</h2>
          <ol className="home-p" style={{ paddingLeft: 22, lineHeight: 1.8, listStyle: "decimal" }}>
            {VILLA.etapas.map((e) => <li key={e}>{e}</li>)}
          </ol>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, marginTop: 16 }}>
            {VILLA.muestras.map((m) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={m} src={`${BASE}/${m}`} alt="Página de ejemplo del manual de construcción" loading="lazy" width={600} height={750}
                style={{ width: "100%", height: "auto", borderRadius: 12, background: "#fff" }} />
            ))}
          </div>

          <h2 className="home-h2" style={{ marginTop: 40, marginBottom: 16 }}>Materiales principales</h2>
          <ul className="home-p" style={{ paddingLeft: 20, lineHeight: 1.7, listStyle: "disc" }}>
            {VILLA.materiales.slice(0, 12).map((m) => <li key={m.id}>{m.nombre}: {m.n}</li>)}
          </ul>
          <p className="home-p">La piscina se llena al final con cubos de agua: entre dos fuentes el agua se regenera sola.</p>

          <h2 className="home-h2" style={{ marginTop: 40, marginBottom: 16 }}>¿La construyes con más gente?</h2>
          <p className="home-p">
            En enero abrimos servers de Minecraft por grupos reducidos, de 8 personas como mucho. Nada de
            desconocidos quemándote la villa. Es gratis.
          </p>
          <p style={{ marginTop: 20 }}>
            <Link href="/register" className="home-btn">Apuntarme gratis</Link>
          </p>
        </article>
      </main>
      <Footer />
    </div>
  );
}
