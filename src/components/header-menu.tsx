"use client";

import Link from "next/link";
import {
  BookOpen,
  ChevronRight,
  CircleUserRound,
  GraduationCap,
  Heart,
  Home,
  LogIn,
  PiggyBank,
  ShoppingBag,
  Store,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";
import { Sheet } from "@/components/ui/sheet";
import { ToggleImagenes } from "@/components/toggle-imagenes";
import { ToggleTema } from "@/components/toggle-tema";
import { ConnectionIndicator } from "@/components/connection-indicator";
import { NAVEGACION, esRutaActiva } from "@/lib/navegacion";

const ICONOS: Record<(typeof NAVEGACION)[number]["href"], LucideIcon> = {
  "/": Home,
  "/productos": ShoppingBag,
  "/vendedores": Store,
  "/como-usar": BookOpen,
  "/formacion": GraduationCap,
  "/financiamiento": PiggyBank,
};

export function HeaderMenu({
  abierto,
  onCerrar,
  pathname,
  hrefCuenta,
  autenticado,
}: {
  abierto: boolean;
  onCerrar: () => void;
  pathname: string;
  hrefCuenta: string;
  autenticado: boolean;
}) {
  return (
    <Sheet
      abierto={abierto}
      onCerrar={onCerrar}
      titulo="Menú"
      descripcion="Todo Pegaso, a un toque."
    >
      <div className="space-y-6">
        <Link
          href={hrefCuenta}
          onClick={onCerrar}
          className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3.5 transition-colors hover:bg-surface-3"
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-card text-primary shadow-card">
            {autenticado ? (
              <CircleUserRound className="size-5" aria-hidden="true" />
            ) : (
              <LogIn className="size-5" aria-hidden="true" />
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">
              {autenticado ? "Mi cuenta" : "Entrar o crear cuenta"}
            </span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              {autenticado
                ? "Tus favoritos, tu cuenta y tu tienda"
                : "Compra, guarda favoritos o vende en Pegaso"}
            </span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>

        <Link
          href="/mi-cuenta#favoritos"
          onClick={onCerrar}
          className="flex min-h-12 items-center gap-3 rounded-2xl px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
        >
          <span className="grid size-9 place-items-center rounded-full bg-surface-2 text-primary">
            <Heart className="size-4" aria-hidden="true" />
          </span>
          <span className="flex-1">Favoritos</span>
          <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
        </Link>

        <Link
          href="/vender"
          onClick={onCerrar}
          className="flex min-h-12 items-center gap-3 rounded-2xl px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
        >
          <span className="grid size-9 place-items-center rounded-full bg-surface-2 text-primary">
            <Store className="size-4" aria-hidden="true" />
          </span>
          <span className="flex-1">
            {autenticado ? "Plan Vendedor" : "Quiero vender"}
          </span>
          <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
        </Link>

        <nav aria-label="Navegación principal" className="space-y-1">
          {NAVEGACION.map((item) => {
            const activa = esRutaActiva(pathname, item.href);
            const Icono = ICONOS[item.href];
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCerrar}
                aria-current={activa ? "page" : undefined}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                  activa
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-surface-2 hover:text-foreground"
                )}
              >
                <span
                  className={cn(
                    "grid size-9 place-items-center rounded-full",
                    activa ? "bg-card/70 text-primary" : "bg-surface-2 text-muted-foreground"
                  )}
                >
                  <Icono className="size-4" aria-hidden="true" />
                </span>
                <span className="flex-1">{item.label}</span>
                {activa && <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />}
              </Link>
            );
          })}
        </nav>

        <div className="rounded-2xl border border-border-subtle p-3.5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium">Preferencias</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Tema e imágenes para tu conexión</p>
            </div>
            <ConnectionIndicator />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <ToggleImagenes />
            <ToggleTema />
            <span className="ml-auto text-xs text-muted-foreground">
              {autenticado ? "Sesión activa" : "Modo invitado"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-border-subtle pt-4 text-xs text-muted-foreground">
          <Link href="/descargar" onClick={onCerrar} className="hover:text-foreground">
            Descargar app
          </Link>
          <Link href="/contacto" onClick={onCerrar} className="hover:text-foreground">
            Contacto
          </Link>
          <Link href="/privacidad" onClick={onCerrar} className="hover:text-foreground">
            Privacidad
          </Link>
        </div>
      </div>
    </Sheet>
  );
}
