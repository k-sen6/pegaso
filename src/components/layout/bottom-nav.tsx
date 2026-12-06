"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, PlusCircle, Store, User, type LucideIcon } from "lucide-react";
import { cn } from "cn";

interface ItemNav {
  href: string;
  label: string;
  icono: LucideIcon;
  exacto?: boolean;
}

const NAV_ITEMS: ItemNav[] = [
  { href: "/", label: "Inicio", icono: Home, exacto: true },
  { href: "/productos", label: "Buscar", icono: Search },
  { href: "/mi-cuenta#productos", label: "Publicar", icono: PlusCircle },
  { href: "/vendedores", label: "Vendedores", icono: Store },
  { href: "/mi-cuenta", label: "Cuenta", icono: User },
];

function vibrar() {
  void import("@capacitor/haptics")
    .then(({ Haptics, ImpactStyle }) =>
      Haptics.impact({ style: ImpactStyle.Light })
    )
    .catch(() => {});
}

export function BottomNav() {
  const pathname = usePathname() ?? "/";

  return (
    <nav
      aria-label="Navegación inferior"
      className={cn(
        "bottom-nav-app fixed bottom-[calc(env(safe-area-inset-bottom)+0.65rem)] left-3 right-3 z-50 mx-auto max-w-md items-stretch justify-around gap-1",
        "rounded-[1.4rem] border border-border-subtle bg-card p-1.5 shadow-float"
      )}
    >
      {NAV_ITEMS.map((item) => {
        const activa = item.exacto
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(item.href.split("#")[0] + "/");
        const Icono = item.icono;
        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={vibrar}
            aria-current={activa ? "page" : undefined}
            className={cn(
              "flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[1.05rem] text-[10px] font-medium transition-colors",
              activa ? "text-primary" : "text-muted-foreground"
            )}
          >
            <span
              className={cn(
                "grid size-9 place-items-center rounded-full transition-all",
                activa
                  ? "bg-primary text-primary-foreground shadow-card"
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
