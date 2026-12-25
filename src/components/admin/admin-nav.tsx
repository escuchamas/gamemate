"use client";

import { Link, usePathname } from "@/i18n/navigation";
import type { Perm } from "@/lib/staff";

// need: qué hace falta para ver la pestaña (owner = solo el dueño; staff = cualquiera del equipo)
const TABS: { href: string; label: string; exact?: boolean; need: "owner" | "staff" | Perm | Perm[] }[] = [
  { href: "/admin", label: "Mensajes", exact: true, need: "owner" },
  { href: "/admin/suggestions", label: "Peticiones", need: "owner" },
  { href: "/admin/users", label: "Usuarios", need: ["ban", "message"] },
  { href: "/admin/parties", label: "Parties", need: "deleteParties" },
  { href: "/admin/reports", label: "Reportes", need: "staff" },
  { href: "/admin/juegos", label: "Juegos fanmade", need: "owner" },
  { href: "/admin/destacados", label: "Destacados", need: "featured" },
  { href: "/admin/instagram", label: "Instagram", need: "owner" },
  { href: "/admin/equipo", label: "Equipo", need: "owner" },
  { href: "/admin/registro", label: "Registro", need: "owner" },
];

export function canSee(need: (typeof TABS)[number]["need"], owner: boolean, perms: Record<Perm, boolean>): boolean {
  if (owner) return true;
  if (need === "owner") return false;
  if (need === "staff") return true;
  return (Array.isArray(need) ? need : [need]).some((p) => perms[p]);
}

export function AdminNav({ unreadMessages, openReports, pendingAppeals, owner, perms }: { unreadMessages: number; openReports: number; pendingAppeals: number; owner: boolean; perms: Record<Perm, boolean> }) {
  const pathname = usePathname();
  const counts: Record<string, number> = { "/admin": unreadMessages, "/admin/reports": openReports, "/admin/registro": pendingAppeals };

  return (
    <nav className="flex gap-1 overflow-x-auto -mb-px" aria-label="Secciones del panel">
      {TABS.filter((t) => canSee(t.need, owner, perms)).map(({ href, label, exact }) => {
        const active = exact ? pathname === href : pathname.startsWith(href);
        const n = counts[href] ?? 0;
        return (
          <Link
            key={href}
            href={href as "/admin"}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2 whitespace-nowrap px-3 py-2.5 text-sm border-b-2 transition-colors ${
              active
                ? "border-[var(--accent)] text-white font-medium"
                : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
            }`}
          >
            {label}
            {n > 0 && (
              <span className="min-w-5 h-5 px-1.5 rounded-full bg-[var(--primary)] text-white text-[11px] font-semibold grid place-items-center">
                {n}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
