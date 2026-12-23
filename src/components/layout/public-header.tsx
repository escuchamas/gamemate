import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "./locale-switcher";
import { PublicNav } from "./public-nav";

// Cabecera de las páginas públicas (portada, juegos, servidores, Qué es GameMate).
// No lee la sesión para que esas páginas puedan servirse ya generadas.
export async function PublicHeader() {
  const tNav = await getTranslations("nav");
  const t = await getTranslations("home");
  return (
    <header className="home-header">
      <Link href="/" className="shrink-0">
        <img src="/logo.png" alt="GameMate" className="h-6 sm:h-8" />
      </Link>
      <PublicNav guidesLabel={tNav("guides")} loginLabel={tNav("login")} signupLabel={t("signup")} />
      <nav aria-label="Cuenta" className="flex items-center gap-2.5 sm:gap-4 pnav-account">
        <LocaleSwitcher />
        <Link href="/login" className="home-link pnav-login">{tNav("login")}</Link>
        <Link href="/register" className="home-btn home-btn--small">{t("signup")}</Link>
      </nav>
    </header>
  );
}
