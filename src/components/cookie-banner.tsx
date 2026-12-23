"use client";

import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("gamemate_cookie_consent")) {
      setVisible(true);
    }
  }, []);

  const accept = () => {
    localStorage.setItem("gamemate_cookie_consent", "1");
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="cookie-banner fixed bottom-0 left-0 right-0 z-[60] p-2 sm:p-4 flex justify-center">
      <div className="max-w-2xl w-full bg-[var(--card)] border border-[var(--card-border)] rounded-xl shadow-xl px-4 py-3 flex flex-row items-center gap-3">
        <p className="text-xs sm:text-sm text-[var(--muted-foreground)] flex-1">
          Solo usamos cookies necesarias para tu sesión. Nada de seguimiento ni publicidad.{" "}
          <Link href="/cookies" className="text-orange-400 hover:underline">
            Política de cookies
          </Link>
        </p>
        <button
          onClick={accept}
          className="flex-shrink-0 px-4 py-2 rounded-lg bg-[var(--primary)] text-white shadow-[0_3px_0_var(--primary-edge)] active:translate-y-[3px] active:shadow-none text-sm font-medium hover:bg-[var(--primary-hover)] transition-colors"
        >
          Entendido
        </button>
      </div>
    </div>
  );
}
