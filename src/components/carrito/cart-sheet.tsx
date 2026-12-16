"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { carrito, totalesCarrito, useCarrito } from "@/lib/carrito";
import { quitarOverlay, registrarOverlay } from "@/lib/overlays";
import { formatearPrecio } from "@/lib/precio";
import { enlaceWhatsApp, mensajeCarrito } from "@/lib/whatsapp";

export function CartSheet() {
  const { abierto, conflicto, items, vendedorNombre, telefono } = useCarrito();
  const [confirmando, setConfirmando] = useState(false);
  const cerrarRef = useRef<HTMLButtonElement>(null);

  const { unidades, totalCup, totalUsd } = totalesCarrito(items);
  const mensaje = useMemo(
    () =>
      mensajeCarrito({
        vendedor: vendedorNombre,
        items,
        totalCup,
        totalUsd,
      }),
    [vendedorNombre, items, totalCup, totalUsd]
  );
  const href = enlaceWhatsApp(telefono, mensaje);

  useEffect(() => {
    if (!abierto) {
      setConfirmando(false);
      return;
    }
    const anterior = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cerrarRef.current?.focus({ preventScroll: true });
    registrarOverlay({ id: "carrito", cerrar: () => carrito.cerrar() });
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") carrito.cerrar();
    };
    window.addEventListener("keydown", alTeclear);
    return () => {
      quitarOverlay("carrito");
      window.removeEventListener("keydown", alTeclear);
      document.body.style.overflow = overflow;
      anterior?.focus?.({ preventScroll: true });
    };
  }, [abierto]);

  if (!abierto) return null;

  function enviar() {
    if (!href) return;
    window.open(href, "_blank", "noopener,noreferrer");
    carrito.vaciar();
    carrito.cerrar();
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-end sm:items-stretch">
      <button
        type="button"
        aria-label="Cerrar carrito"
        onClick={() => carrito.cerrar()}
        className="absolute inset-0 bg-overlay supports-[backdrop-filter]:backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="carrito-titulo"
        className="relative flex max-h-[calc(100dvh-var(--safe-area-inset-bottom,0))] w-full flex-col overflow-hidden rounded-t-[2rem] bg-card shadow-sheet animate-fade-in supports-[backdrop-filter]:bg-card/[0.94] supports-[backdrop-filter]:backdrop-blur-2xl sm:max-h-none sm:max-w-2xl sm:rounded-l-[2rem] sm:rounded-r-none safe-area-bottom"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border-subtle bg-card px-5 py-4 supports-[backdrop-filter]:bg-card/80 supports-[backdrop-filter]:backdrop-blur-xl">
          <div>
            <h2 id="carrito-titulo" className="text-lg font-semibold tracking-tight">
              {confirmando ? "Confirmar pedido" : "Tu pedido"}
            </h2>
            {vendedorNombre && !confirmando && (
              <p className="mt-0.5 text-xs text-muted-foreground">{vendedorNombre}</p>
            )}
          </div>
          <button
            ref={cerrarRef}
            type="button"
            onClick={() => carrito.cerrar()}
            aria-label="Cerrar carrito"
            className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        {conflicto ? (
          <div className="flex flex-1 flex-col justify-center gap-5 p-6">
            <div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Tu pedido actual es de <strong className="text-foreground">{vendedorNombre}</strong>.
                Para añadir <strong className="text-foreground">{conflicto.nombre}</strong> hay que
                vaciar el carrito, porque cada pedido va a un solo vendedor.
              </p>
            </div>
            <div className="grid gap-2">
              <Button type="button" onClick={() => carrito.confirmarConflicto()}>
                Vaciar y añadir
              </Button>
              <Button type="button" variant="outline" onClick={() => carrito.cancelarConflicto()}>
                Mantener pedido actual
              </Button>
            </div>
          </div>
        ) : confirmando ? (
          <>
            <div className="flex-1 overflow-y-auto p-5">
              <p className="text-sm text-muted-foreground">
                Revisa el pedido antes de enviarlo por WhatsApp a{" "}
                <strong className="text-foreground">{vendedorNombre || "el vendedor"}</strong>.
              </p>
              <p className="mt-2 rounded-2xl bg-primary/5 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                No necesitas cuenta para comprar: puedes enviar tu pedido como
                invitado. La cuenta solo es necesaria para guardar favoritos,
                valorar con estrellas o vender.
              </p>
              <ul className="mt-5 divide-y divide-border-subtle border-y border-border-subtle">
                {items.map((item) => (
                  <li key={item.productoId} className="flex items-baseline justify-between gap-3 py-3 text-sm">
                    <span className="min-w-0">
                      <span className="font-medium">{item.nombre}</span>
                      <span className="ml-2 text-muted-foreground">× {item.cantidad}</span>
                    </span>
                    <span className="shrink-0 font-mono text-sm">
                      {formatearPrecio(item.moneda, item.precio * item.cantidad)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 space-y-1.5">
                {totalCup > 0 && (
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm text-muted-foreground">Total CUP</span>
                    <span className="font-mono text-2xl font-semibold">
                      {formatearPrecio("CUP", totalCup)}
                    </span>
                  </div>
                )}
                {totalUsd > 0 && (
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm text-muted-foreground">Total USD</span>
                    <span className="font-mono text-2xl font-semibold">
                      {formatearPrecio("USD", totalUsd)}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div className="grid gap-2 border-t border-border-subtle p-5">
              {href ? (
                <Button type="button" size="lg" onClick={enviar} className="gap-2">
                  <WhatsAppIcon />
                  Enviar por WhatsApp
                </Button>
              ) : (
                <p className="rounded-2xl bg-surface-2 px-4 py-3 text-sm text-muted-foreground">
                  El vendedor todavía no añadió un número de WhatsApp.
                </p>
              )}
              <Button type="button" variant="ghost" onClick={() => setConfirmando(false)} className="gap-2">
                <ArrowLeft className="size-4" aria-hidden="true" />
                Volver al pedido
              </Button>
            </div>
          </>
        ) : items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-surface-2 text-muted-foreground">
              <ShoppingBag className="size-6" aria-hidden="true" />
            </span>
            <div>
              <p className="font-medium">Tu carrito está vacío</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Añade productos del catálogo para preparar un pedido.
              </p>
            </div>
            <Button asChild variant="outline" onClick={() => carrito.cerrar()}>
              <Link href="/productos">Ver productos</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto">
              <ul className="divide-y">
                {items.map((item) => (
                  <li key={item.productoId} className="flex gap-3 p-4">
                    <div className="size-20 shrink-0 overflow-hidden rounded-2xl bg-surface-2">
                      {item.fotoUrl ? (
                        <img
                          src={item.fotoUrl}
                          alt=""
                          loading="lazy"
                          className="size-full object-cover"
                        />
                      ) : (
                        <span className="grid size-full place-items-center text-xs text-muted-foreground">
                          Sin foto
                        </span>
                      )}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/producto?slug=${item.slug}`}
                          onClick={() => carrito.cerrar()}
                          className="line-clamp-2 text-sm font-medium hover:underline"
                        >
                          {item.nombre}
                        </Link>
                        <button
                          type="button"
                          onClick={() => carrito.quitar(item.productoId)}
                          aria-label={`Quitar ${item.nombre}`}
                          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      </div>
                      <p className="mt-1 font-mono text-sm text-muted-foreground">
                        {formatearPrecio(item.moneda, item.precio)}
                      </p>
                      <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                        <div className="inline-flex items-center rounded-full bg-surface-2">
                          <button
                            type="button"
                            onClick={() => carrito.cambiarCantidad(item.productoId, -1)}
                            aria-label={`Quitar una unidad de ${item.nombre}`}
                            className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
                          >
                            <Minus className="size-4" aria-hidden="true" />
                          </button>
                          <span className="w-8 text-center font-mono text-sm">{item.cantidad}</span>
                          <button
                            type="button"
                            onClick={() => carrito.cambiarCantidad(item.productoId, 1)}
                            aria-label={`Añadir una unidad de ${item.nombre}`}
                            className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
                          >
                            <Plus className="size-4" aria-hidden="true" />
                          </button>
                        </div>
                        <span className="font-mono text-sm font-semibold">
                          {formatearPrecio(item.moneda, item.precio * item.cantidad)}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t border-border-subtle bg-card p-5 supports-[backdrop-filter]:bg-card/80 supports-[backdrop-filter]:backdrop-blur-xl">
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-muted-foreground">
                  {unidades} {unidades === 1 ? "producto" : "productos"}
                </span>
                <div className="text-right font-mono text-xl font-semibold">
                  {totalCup > 0 && <p>{formatearPrecio("CUP", totalCup)}</p>}
                  {totalUsd > 0 && <p>{formatearPrecio("USD", totalUsd)}</p>}
                </div>
              </div>
              <Button
                type="button"
                size="lg"
                className="mt-4 w-full"
                onClick={() => setConfirmando(true)}
              >
                Confirmar pedido
              </Button>
              <p className="mt-2 text-center text-xs text-muted-foreground">
                El pago y la entrega se acuerdan directo con el vendedor.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.8 14.08c-.24.68-1.42 1.3-1.96 1.34-.5.04-.98.23-3.3-.69-2.78-1.1-4.55-3.94-4.69-4.12-.14-.18-1.12-1.49-1.12-2.84 0-1.35.71-2.01.96-2.29.25-.27.54-.34.72-.34.18 0 .36 0 .52.01.17.01.39-.06.61.46.23.55.78 1.9.85 2.04.07.14.12.31.02.49-.1.18-.15.29-.29.45-.14.16-.3.36-.43.48-.14.14-.29.29-.12.57.17.28.75 1.24 1.61 2.01 1.11.99 2.05 1.3 2.34 1.44.29.14.46.12.63-.07.17-.19.73-.85.92-1.14.19-.29.39-.24.65-.14.26.1 1.65.78 1.93.92.28.14.47.21.54.33.07.12.07.69-.17 1.37Z" />
    </svg>
  );
}
