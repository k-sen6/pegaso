"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CircleUserRound, Menu, Search } from "lucide-react";
import { Logo } from "@/components/logo";
import { HeaderMenu } from "@/components/header-menu";
import { ConnectionIndicator } from "@/components/connection-indicator";
import { ToggleTema } from "@/components/toggle-tema";
import { ToggleImagenes } from "@/components/toggle-imagenes";
import { CartButton } from "@/components/carrito/cart-button";
import { cn } from "cn";
import { useSesion } from "@/lib/auth";
import { NAVEGACION, esRutaActiva } from "@/lib/navegacion";

export function Header() {
  const pathname = usePathname() ?? "/";
  const [abierto, setAbierto] = useState(false);
  const { session } = useSesion();
  const hrefCuenta = session ? "/mi-cuenta" : "/entrar";

  useEffect(() => {
    setAbierto(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 px-3 pt-[calc(env(safe-area-inset-top)+0.5rem)] sm:px-4">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-2 rounded-2xl border border-border-subtle bg-card/90 px-3 shadow-card backdrop-blur-xl supports-[backdrop-filter]:bg-card/85 sm:h-16 sm:gap-4 sm:rounded-full sm:px-5">
        <Link href="/" className="shrink-0" aria-label="Pegaso, inicio">
          <Logo />
        </Link>

        <nav aria-label="Navegación principal" className="hidden items-center gap-1 md:flex">
          {NAVEGACION.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={esRutaActiva(pathname, item.href) ? "page" : undefined}
              className={cn(
                "rounded-full px-3.5 py-2.5 text-sm font-medium transition-colors",
                esRutaActiva(pathname, item.href)
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-surface-2 hover:text-foreground"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <Link
            href="/productos"
            aria-label="Buscar productos"
            className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            <Search className="size-5" aria-hidden="true" />
          </Link>
          <ConnectionIndicator className="hidden xl:inline-flex" />
          <ToggleImagenes className="hidden lg:inline-flex" />
          <ToggleTema className="hidden lg:inline-flex" />
          <CartButton />
          <Link
            href={hrefCuenta}
            aria-label={session ? "Mi cuenta" : "Iniciar sesión"}
            className="hidden size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground md:inline-flex"
          >
            <CircleUserRound className="size-5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setAbierto((valor) => !valor)}
            aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
            aria-haspopup="dialog"
            aria-expanded={abierto}
            className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground md:hidden"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <HeaderMenu
        abierto={abierto}
        onCerrar={() => setAbierto(false)}
        pathname={pathname}
        hrefCuenta={hrefCuenta}
        autenticado={Boolean(session)}
      />
    </header>
  );
}
