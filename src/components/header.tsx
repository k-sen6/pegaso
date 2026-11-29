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
    <header className="sticky top-0 z-40 border-b bg-card/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0" aria-label="Pegaso, inicio">
          <Logo />
        </Link>

        <nav
          aria-label="Navegación principal"
          className={cn(
            "items-center gap-1 md:flex",
            abierto
              ? "absolute left-0 right-0 top-full flex flex-col items-stretch gap-1 border-b bg-card p-4 md:static md:flex-row md:border-0 md:p-0"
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
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                activa(n.href)
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {n.label}
            </Link>
          ))}
          <div className="mt-3 flex items-center gap-3 border-t pt-3 md:hidden">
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
            className="inline-flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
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
            className="hidden size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground sm:inline-flex"
          >
            <CircleUserRound className="size-5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setAbierto(!abierto)}
            aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={abierto}
            className="inline-flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:hidden"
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
