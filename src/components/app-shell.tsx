"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { BottomNav } from "@/components/layout/bottom-nav";
import { CartSheet } from "@/components/carrito/cart-sheet";
import { OfflineBanner } from "@/components/offline-banner";
import { BASE } from "@/lib/base";

const RUTAS_EDITOR = new Set([
  "/mi-cuenta/productos/nuevo",
  "/mi-cuenta/productos/editar",
]);

function rutaSinBase(pathname: string): string {
  const base = BASE.replace(/\/+$/, "");
  let ruta = pathname;
  if (base && ruta.startsWith(base)) ruta = ruta.slice(base.length);
  ruta = ruta.replace(/\/+$/, "");
  return ruta || "/";
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/";
  const ruta = rutaSinBase(pathname);
  const esEditor = RUTAS_EDITOR.has(ruta);
  const esFichaProducto = ruta === "/producto";

  if (esEditor) {
    return <main className="min-h-dvh bg-background">{children}</main>;
  }

  return (
    <>
      <OfflineBanner />
      <div className="flex min-h-dvh flex-col">
        <Header />
        <main className={esFichaProducto ? "flex-1" : "main-safe flex-1"}>
          {children}
        </main>
        <Footer />
        {!esFichaProducto && <BottomNav />}
        <CartSheet />
      </div>
    </>
  );
}
