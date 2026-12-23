"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { Home, Users, Layers, Server, Gamepad2, History, Plus, LayoutGrid } from "lucide-react";
import { GameIcon } from "@/components/game-icon";

export type SideGame = { value: string; label: string; open: number };

const SECTIONS = [
  { href: "/inicio", label: "Inicio", Icon: Home },
  { href: "/parties", label: "Parties", Icon: Users },
  { href: "/descubrir", label: "Descubrir", Icon: Layers },
  { href: "/servers", label: "Servidores", Icon: Server },
  { href: "/juegos-fanmade", label: "Juegos fanmade", Icon: Gamepad2 },
  { href: "/history", label: "Historial", Icon: History },
] as const;

// Columna izquierda (PC ancho): secciones y juegos con sus parties abiertas
export function SideNav({ games, totalOpen }: { games: SideGame[]; totalOpen: number }) {
  const pathname = usePathname();
  const game = useSearchParams().get("game") ?? "";
  const onParties = pathname === "/parties";
  const item = (on: boolean) => `side-item${on ? " side-item--on" : ""}`;

  return (
    <nav aria-label="Secciones y juegos" className="flex flex-col gap-5">
      <Link href="/parties/new" className="side-create"><Plus className="w-4 h-4" aria-hidden /> Crear party</Link>

      <div>
        <p className="side-title">Explorar</p>
        <ul className="flex flex-col gap-0.5">
          {SECTIONS.map(({ href, label, Icon }) => {
            const on = href === "/parties" ? onParties && !game : pathname === href || pathname.startsWith(href + "/");
            return (
              <li key={href}>
                <Link href={href} aria-current={on ? "page" : undefined} className={item(on)}>
                  <Icon className="w-4 h-4" aria-hidden /> <span className="flex-1">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        <p className="side-title">Juegos</p>
        <ul className="flex flex-col gap-0.5">
          <li>
            <Link href="/parties" className={item(onParties && !game)}>
              <span className="side-gicon"><LayoutGrid className="w-4 h-4" aria-hidden /></span>
              <span className="flex-1">Todos</span>
              {totalOpen > 0 && <span className="side-count">{totalOpen}</span>}
            </Link>
          </li>
          {games.map((g) => {
            const on = onParties && game === g.value;
            return (
              <li key={g.value}>
                <Link href={`/parties?game=${g.value}`} aria-current={on ? "page" : undefined} className={item(on)}>
                  <GameIcon game={g.value} size="sm" />
                  <span className="flex-1 truncate">{g.label}</span>
                  {g.open > 0 && <span className="side-count">{g.open}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
