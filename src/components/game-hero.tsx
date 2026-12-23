import { Link } from "@/i18n/navigation";
import { JsonLd } from "@/components/json-ld";
import { SITE_URL } from "@/lib/seo";

// Cabecera de las páginas de juego: miga de pan (visible y en schema.org),
// la imagen del juego limpia y el titular debajo, sin texto encima de la ilustración.
export function GameHero({
  img, alt, title, crumbs,
}: {
  img: string;
  alt: string;
  title: string;
  /** Ruta sin la portada: [{ name, path }]; el último es la página actual */
  crumbs: { name: string; path: string }[];
}) {
  const all = [{ name: "Inicio", path: "" }, ...crumbs];
  return (
    <div className="game-hero">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: all.map((c, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: c.name,
            item: `${SITE_URL}/es${c.path}`,
          })),
        }}
      />
      <nav aria-label="Ruta de navegación" className="game-crumbs">
        {all.map((c, i) => (
          <span key={c.path}>
            {i > 0 && <span aria-hidden> / </span>}
            {i < all.length - 1 ? <Link href={c.path || "/"}>{c.name}</Link> : <span aria-current="page">{c.name}</span>}
          </span>
        ))}
      </nav>
      <div className="game-hero-art">
        <img src={img} alt={alt} width={800} height={300} fetchPriority="high" />
      </div>
      <h1 className="home-h1 game-h1">{title}</h1>
    </div>
  );
}
