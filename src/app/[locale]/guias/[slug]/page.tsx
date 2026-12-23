import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PublicHeader } from "@/components/layout/public-header";
import { Footer } from "@/components/layout/footer";
import { JsonLd, faqJsonLd } from "@/components/json-ld";
import { GuideBody, GuideFaq } from "@/components/guide-article";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { GUIAS, guideBySlug } from "@/lib/guias";

type Props = { params: Promise<{ locale: string; slug: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return GUIAS.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const g = guideBySlug(slug);
  if (!g) return {};
  return {
    title: g.title,
    description: g.description,
    alternates: localeAlternates("es", `/guias/${g.slug}`, { esOnly: true }),
    openGraph: { type: "article", title: g.h1, description: g.description, url: `${SITE_URL}/es/guias/${g.slug}`, modifiedTime: g.updated },
  };
}

const fecha = (d: string) => new Date(d).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });

export default async function GuidePage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const g = guideBySlug(slug);
  if (!g) notFound();
  const url = `${SITE_URL}/es/guias/${g.slug}`;
  return (
    <div className="home min-h-screen flex flex-col">
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "Article",
        headline: g.h1,
        description: g.description,
        inLanguage: "es-ES",
        dateModified: g.updated,
        mainEntityOfPage: url,
        author: { "@type": "Organization", name: "Equipo de GameMate", url: SITE_URL },
        publisher: { "@id": `${SITE_URL}/#org` },
      }} />
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: `${SITE_URL}/es` },
          { "@type": "ListItem", position: 2, name: "Guías", item: `${SITE_URL}/es/guias` },
          { "@type": "ListItem", position: 3, name: g.h1, item: url },
        ],
      }} />
      <JsonLd data={faqJsonLd(g.faq)} />
      <PublicHeader />
      <main className="flex-1 home-section guide-wrap">
        <nav aria-label="Ruta de navegación" className="game-crumbs">
          <Link href="/">Inicio</Link> / <Link href="/guias">Guías</Link> / <span aria-current="page">{g.h1}</span>
        </nav>
        <h1 className="home-h1 game-h1">{g.h1}</h1>
        <p className="guide-meta">Equipo de GameMate · actualizada el {fecha(g.updated)} · {g.readMinutes} min de lectura</p>
        <p className="home-lead">{g.description}</p>
        <GuideBody guide={g} />
        <GuideFaq faq={g.faq} />
        <p className="guide-more">Más guías: {GUIAS.filter((o) => o.slug !== g.slug).map((o, i) => (
          <span key={o.slug}>{i > 0 && " · "}<Link href={`/guias/${o.slug}`} className="home-inline-link">{o.h1}</Link></span>
        ))}</p>
      </main>
      <Footer />
    </div>
  );
}
