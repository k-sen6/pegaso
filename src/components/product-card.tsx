"use client";

import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import type { Cooperativa, Producto } from "@/lib/catalogo";
import { formatoPrecioCup } from "@/lib/precio";
import { cn } from "cn";
import { PortadaOptin } from "@/components/portada-optin";
import { AddToCart } from "@/components/carrito/add-to-cart";

export function ProductCard({
  producto,
  cooperativa,
  className,
  fotoUrl,
}: {
  producto: Producto;
  cooperativa?: Cooperativa | null;
  className?: string;
  fotoUrl?: string | null;
}) {
  const verificado = cooperativa?.verificacion === "verificado";
  const nombreCoop = cooperativa?.nombre ?? "";
  const provinciaCoop = cooperativa?.provincia ?? "";

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl bg-card p-2 shadow-card transition-[transform,box-shadow] duration-200",
        "hover:shadow-premium motion-safe:hover:-translate-y-0.5",
        className
      )}
    >
      <div className="relative">
        <Link
          href={`/producto?slug=${producto.slug}`}
          className="block overflow-hidden rounded-[1.1rem] bg-muted focus-visible:outline-none"
          aria-label={`${producto.nombre}, ${formatoPrecioCup(producto.precio_cup)}`}
        >
          <PortadaOptin
            temaId="generica"
            hue={producto.hue ?? 82}
            nombre={producto.nombre}
            fotoUrl={fotoUrl}
            className="product-media aspect-[4/5]"
          />
        </Link>
        <AddToCart
          producto={producto}
          cooperativa={cooperativa ?? null}
          fotoUrl={fotoUrl}
          iconOnly
          variant="secondary"
          className="absolute bottom-2.5 right-2.5 size-10 bg-card text-foreground shadow-float hover:bg-surface-2"
        />
      </div>

      <div className="mt-3 flex flex-col gap-1 px-1.5 pb-1.5">
        <h3 className="line-clamp-2 text-[0.92rem] font-semibold leading-snug tracking-[-0.01em]">
          <Link href={`/producto?slug=${producto.slug}`} className="hover:underline underline-offset-4">
            {producto.nombre}
          </Link>
        </h3>
        <div className="flex items-center gap-1.5">
          <p className="font-mono text-base font-semibold tabular-nums">
            {formatoPrecioCup(producto.precio_cup)}
          </p>
          {verificado && (
            <BadgeCheck className="size-3.5 shrink-0 text-success" aria-label="Vendedor verificado" />
          )}
        </div>
        {nombreCoop && (
          <p className="truncate text-xs text-muted-foreground">
            {nombreCoop}, {provinciaCoop}
          </p>
        )}
      </div>
    </article>
  );
}
