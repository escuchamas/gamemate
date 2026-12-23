"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

// En móvil, cada bloque del pie es un desplegable cerrado; desde 640px se abre solo y no se puede cerrar.
// Los enlaces están siempre en el HTML (Google los sigue viendo aunque estén plegados).
export function FooterSection({ title, children }: { title: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const sync = () => { if (ref.current && mq.matches) ref.current.open = true; };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return (
    <details ref={ref} className="ft-sec">
      <summary className="ft-sum">
        {title}
        <ChevronDown className="ft-chev w-4 h-4" aria-hidden />
      </summary>
      <div className="ft-links">{children}</div>
    </details>
  );
}
