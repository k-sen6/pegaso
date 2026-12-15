"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, PlusCircle, Store, User, type LucideIcon } from "lucide-react";
import { cn } from "cn";
import { vibrar } from "@/lib/haptics";

interface ItemNav {
  href: string;
  label: string;
  icono: LucideIcon;
  exacto?: boolean;
  prefijos?: string[];
  excluir?: string[];
}

const NAV_ITEMS: ItemNav[] = [
  { href: "/", label: "Inicio", icono: Home, exacto: true },
  { href: "/productos", label: "Buscar", icono: Search, prefijos: ["/productos", "/producto"] },
  {
    href: "/mi-cuenta/productos",
    label: "Publicar",
    icono: PlusCircle,
    prefijos: ["/mi-cuenta/productos"],
  },
  { href: "/vendedores", label: "Vendedores", icono: Store },
  {
    href: "/mi-cuenta",
    label: "Cuenta",
    icono: User,
    prefijos: ["/mi-cuenta"],
    excluir: ["/mi-cuenta/productos"],
  },
];

export function BottomNav() {
  const pathname = (usePathname() ?? "/").replace(/\/+$/, "") || "/";

  return (
    <nav
      aria-label="Navegación inferior"
      className={cn(
        "bottom-nav-app glass-strong fixed bottom-[calc(env(safe-area-inset-bottom)+0.65rem)] left-3 right-3 z-50 mx-auto max-w-md items-stretch justify-around gap-1",
        "rounded-[1.65rem] p-1.5 shadow-float"
      )}
    >
      {NAV_ITEMS.map((item) => {
        const prefijos = item.prefijos ?? [item.href.split("#")[0]];
        const excluida = (item.excluir ?? []).some(
          (prefijo) =>
            pathname === prefijo || pathname.startsWith(`${prefijo}/`)
        );
        const activa =
          !excluida &&
          (item.exacto
            ? pathname === item.href
            : prefijos.some(
                (prefijo) =>
                  pathname === prefijo || pathname.startsWith(`${prefijo}/`)
              ));
        const Icono = item.icono;
        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={vibrar}
            aria-current={activa ? "page" : undefined}
            className={cn(
              "flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[1.15rem] text-[10px] font-semibold transition-colors duration-150",
              activa ? "text-primary" : "text-muted-foreground"
            )}
          >
            <span
              className={cn(
                "grid size-9 place-items-center rounded-full transition-[transform,background-color,color,box-shadow] duration-200",
                activa
                  ? "scale-105 bg-primary text-primary-foreground shadow-card"
                  : "bg-transparent text-muted-foreground"
              )}
            >
              <Icono className="size-5" aria-hidden="true" />
            </span>
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
