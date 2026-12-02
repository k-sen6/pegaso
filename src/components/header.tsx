"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CircleUserRound, Menu, Search, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { ConnectionIndicator } from "@/components/connection-indicator";
import { ToggleTema } from "@/components/toggle-tema";
import { ToggleImagenes } from "@/components/toggle-imagenes";
import { CartButton } from "@/components/carrito/cart-button";
import { cn } from "cn";
import { useSesion } from "@/lib/auth";

const NAV = [
  { href: "/", label: "Inicio" },
  { href: "/productos", label: "Productos" },
  { href: "/vendedores", label: "Vendedores" },
  { href: "/formacion", label: "Formación" },
  { href: "/financiamiento", label: "Financiamiento" },
];

export function Header() {
  const pathname = usePathname() ?? "/";
  const [abierto, setAbierto] = useState(false);
  const { session } = useSesion();
  const hrefCuenta = session ? "/mi-cuenta" : "/entrar";

  const activa = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 px-3 pt-[calc(env(safe-area-inset-top)+0.5rem)] sm:px-4">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-2 rounded-full border border-border/70 bg-card/80 px-3 shadow-card backdrop-blur-xl supports-[backdrop-filter]:bg-card/70 sm:gap-4 sm:px-5">
        <Link href="/" className="shrink-0" aria-label="Pegaso, inicio">
          <Logo />
        </Link>

        <nav
          aria-label="Navegación principal"
          className={cn(
            "items-center gap-1 md:flex",
            abierto
              ? "absolute left-3 right-3 top-[calc(100%+0.5rem)] flex flex-col items-stretch gap-1 rounded-3xl border border-border/70 bg-card/95 p-3 shadow-premium backdrop-blur-xl md:static md:flex-row md:border-0 md:bg-transparent md:p-0 md:shadow-none md:backdrop-blur-none"
              : "hidden"
          )}
        >
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={activa(n.href) ? "page" : undefined}
              onClick={() => setAbierto(false)}
              className={cn(
                "rounded-full px-4 py-2.5 text-sm font-medium transition-colors",
                activa(n.href)
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {n.label}
            </Link>
          ))}
          <div className="mt-2 flex items-center gap-3 border-t border-border/60 pt-3 md:hidden">
            <ToggleImagenes />
            <ToggleTema />
            <ConnectionIndicator />
            <Link
              href={hrefCuenta}
              onClick={() => setAbierto(false)}
              className="ml-auto inline-flex items-center gap-2 text-sm font-medium text-muted-foreground"
            >
              <CircleUserRound className="size-4" aria-hidden="true" />
              {session ? "Mi cuenta" : "Entrar"}
            </Link>
          </div>
        </nav>

        <div className="flex items-center gap-1">
          <Link
            href="/productos"
            aria-label="Buscar productos"
            className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Search className="size-5" aria-hidden="true" />
          </Link>
          <ConnectionIndicator className="hidden lg:inline-flex" />
          <ToggleImagenes className="hidden sm:inline-flex" />
          <ToggleTema className="hidden sm:inline-flex" />
          <CartButton />
          <Link
            href={hrefCuenta}
            aria-label={session ? "Mi cuenta" : "Iniciar sesión"}
            className="hidden size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:inline-flex"
          >
            <CircleUserRound className="size-5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setAbierto(!abierto)}
            aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={abierto}
            className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:hidden"
          >
            {abierto ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
