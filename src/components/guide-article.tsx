import { Link } from "@/i18n/navigation";
import type { Guide } from "@/lib/guias";

// Cuerpo de una guía: texto legible (ancho de línea cómodo) con el estilo de la portada.
export function GuideBody({ guide }: { guide: Guide }) {
  return (
    <div className="guide-body">
      {guide.body.map((b, i) => {
        if (b.type === "h2") return <h2 key={i} className="home-h3 guide-h2">{b.text}</h2>;
        if (b.type === "p") return <p key={i}>{b.text}</p>;
        const Tag = b.type === "steps" ? "ol" : "ul";
        return (
          <Tag key={i} className={b.type === "steps" ? "guide-steps" : "guide-list"}>
            {b.items.map((it) => <li key={it}>{it}</li>)}
          </Tag>
        );
      })}
      {guide.game && (
        <p className="guide-cta">
          <Link href={guide.game.href} className="home-btn">{guide.game.cta}</Link>
        </p>
      )}
    </div>
  );
}

export function GuideFaq({ faq }: { faq: Guide["faq"] }) {
  return (
    <section className="guide-faq">
      <h2 className="home-h2">Preguntas frecuentes</h2>
      {faq.map((f) => (
        <div key={f.q} className="guide-faq-item">
          <h3 className="home-h3">{f.q}</h3>
          <p className="home-p">{f.a}</p>
        </div>
      ))}
    </section>
  );
}
