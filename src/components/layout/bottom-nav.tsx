"use client";

import { Home, Users, Bell, User, Plus } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";

// Barra inferior para móvil (solo con sesión): las 4 secciones de uso diario
// y, en el centro, el botón grande de crear party.
export function BottomNav({ friendRequests, notifications }: { friendRequests: number; notifications: number }) {
  const pathname = usePathname();
  const active = (href: string, exact = false) => (exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

  const Item = ({ href, label, Icon, badge, exact }: { href: string; label: string; Icon: typeof Home; badge?: number; exact?: boolean }) => {
    const on = active(href, exact);
    return (
      <Link href={href as "/parties"} aria-current={on ? "page" : undefined} className={`bnav-item ${on ? "bnav-item--on" : ""}`}>
        <span className="relative">
          <Icon className="w-[22px] h-[22px]" strokeWidth={on ? 2.4 : 1.8} aria-hidden />
          {!!badge && badge > 0 && <span className="bnav-badge">{badge > 9 ? "9+" : badge}<span className="sr-only"> pendientes</span></span>}
        </span>
        <span>{label}</span>
      </Link>
    );
  };

  return (
    <nav aria-label="Navegación principal" className="bnav">
      <Item href="/parties" label="Parties" Icon={Home} exact />
      <Item href="/friends" label="Amigos" Icon={Users} badge={friendRequests} />
      <Link href="/parties/new" className={`bnav-fab ${active("/parties/new", true) ? "bnav-fab--on" : ""}`} aria-label="Crear party">
        <Plus className="w-7 h-7" strokeWidth={2.6} aria-hidden />
      </Link>
      <Item href="/notifications" label="Alertas" Icon={Bell} badge={notifications} />
      <Item href="/profile" label="Perfil" Icon={User} />
    </nav>
  );
}
