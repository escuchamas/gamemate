import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";

export async function Footer() {
  const t = await getTranslations("footer");
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[var(--card-border)] bg-[var(--background)] mt-auto">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <img src="/icon.png" alt="GameMate" className="h-7 w-7 rounded-full" />
              <span className="font-semibold text-white">GameMate</span>
            </div>
            <p className="text-xs text-[var(--muted-foreground)]">{t("tagline")}</p>
          </div>

          {/* Juegos y guías: enlazan las páginas que queremos posicionar */}
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-[var(--foreground)] mb-1">{t("games")}</p>
            <Link href="/minecraft" className="text-sm text-[var(--muted-foreground)] hover:text-white transition-colors">Minecraft</Link>
            <Link href="/league-of-legends" className="text-sm text-[var(--muted-foreground)] hover:text-white transition-colors">League of Legends</Link>
            <Link href="/league-of-legends/buscar-duo" className="text-sm text-[var(--muted-foreground)] hover:text-white transition-colors">Buscar duo LoL</Link>
            <Link href="/project-zomboid" className="text-sm text-[var(--muted-foreground)] hover:text-white transition-colors">Project Zomboid</Link>
            <Link href="/pokemon" className="text-sm text-[var(--muted-foreground)] hover:text-white transition-colors">Pokémon Dualocke</Link>
            <Link href="/ver-series-y-anime" className="text-sm text-[var(--muted-foreground)] hover:text-white transition-colors">Ver series y anime</Link>
            <Link href="/juegos-fanmade" className="text-sm text-[var(--muted-foreground)] hover:text-white transition-colors">Juegos fanmade</Link>
            <Link href="/guias" className="text-sm text-[var(--muted-foreground)] hover:text-white transition-colors">{t("guides")}</Link>
          </div>

          {/* Links principales */}
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-[var(--foreground)] mb-1">
              {t("platform")}
            </p>
            <Link href="/que-es-gamemate" className="text-sm text-[var(--muted-foreground)] hover:text-white transition-colors">
              {t("about")}
            </Link>
            <Link href="/servers" className="text-sm text-[var(--muted-foreground)] hover:text-white transition-colors">
              {t("servers")}
            </Link>
            <Link href="/contact" className="text-sm text-[var(--muted-foreground)] hover:text-white transition-colors">
              {t("contact")}
            </Link>
            <Link href="/donations" className="text-sm text-[var(--muted-foreground)] hover:text-white transition-colors">
              {t("donations")}
            </Link>
            <Link href="/suggestions" className="text-sm text-[var(--muted-foreground)] hover:text-white transition-colors">
              {t("suggestions")}
            </Link>
          </div>

          {/* Legal */}
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-[var(--foreground)] mb-1">
              {t("legal")}
            </p>
            <Link href="/terms" className="text-sm text-[var(--muted-foreground)] hover:text-white transition-colors">
              {t("terms")}
            </Link>
            <Link href="/privacy" className="text-sm text-[var(--muted-foreground)] hover:text-white transition-colors">
              {t("privacy")}
            </Link>
            <Link href="/cookies" className="text-sm text-[var(--muted-foreground)] hover:text-white transition-colors">
              {t("cookies")}
            </Link>
            <Link href="/legal" className="text-sm text-[var(--muted-foreground)] hover:text-white transition-colors">
              {t("legalNotice")}
            </Link>
          </div>
        </div>

        <div className="border-t border-[var(--card-border)] mt-6 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-xs text-[var(--muted-foreground)]">{t("rights", { year })}</p>
          <p className="text-xs text-[var(--muted-foreground)]">{t("madeWith")}</p>
        </div>
      </div>
    </footer>
  );
}
