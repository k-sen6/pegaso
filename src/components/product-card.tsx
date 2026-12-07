"use client";

import Link from "next/link";
import { BadgeCheck, MapPin, Package, ShieldCheck, Truck } from "lucide-react";
import type { Cooperativa, Producto } from "@/lib/catalogo";
import { formatoPrecioCup } from "@/lib/precio";
import {
  condicionTexto,
  envioTexto,
  etiquetasProducto,
  garantiaTexto,
  valoracionProducto,
} from "@/lib/producto-presentacion";
import { cn } from "cn";
import { PortadaOptin } from "@/components/portada-optin";
import { ProductTags } from "@/components/product-tags";
import { RatingStars } from "@/components/rating-stars";
import { AddToCart } from "@/components/carrito/add-to-cart";
import { FavoriteButton } from "@/components/favorite-button";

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
  const ubicacion = [cooperativa?.municipio, cooperativa?.provincia]
    .filter(Boolean)
    .join(", ");
  const etiquetas = etiquetasProducto(producto, 2);
  const valoracion = valoracionProducto(producto);
  const condicion = condicionTexto(producto.condicion);
  const envio = envioTexto(producto.envio_disponible);
  const garantia = garantiaTexto(producto.garantia_dias);
  const precioAnterior = producto.precio_anterior_cup;
  const mostrarPrecioAnterior =
    precioAnterior != null && precioAnterior > producto.precio_cup;
  const detalles = [condicion, envio ? "Envío" : null, garantia].filter(
    (detalle): detalle is string => Boolean(detalle)
  );

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-[1.55rem] border border-border-subtle bg-card p-2 shadow-card transition-[transform,box-shadow,border-color] duration-200",
        "hover:border-border hover:shadow-premium motion-safe:hover:-translate-y-0.5",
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
        {etiquetas.length > 0 && (
          <ProductTags
            etiquetas={etiquetas}
            className="pointer-events-none absolute left-2 top-2 z-10 max-w-[calc(100%-3.5rem)]"
          />
        )}
        <FavoriteButton
          productoId={producto.id}
          nombre={producto.nombre}
          size="md"
          className="absolute right-2 top-2 z-10"
        />
        <AddToCart
          producto={producto}
          cooperativa={cooperativa ?? null}
          fotoUrl={fotoUrl}
          iconOnly
          variant="secondary"
          className="absolute bottom-2.5 right-2.5 size-10 bg-card text-foreground shadow-float hover:bg-surface-2"
        />
      </div>

      <div className="mt-2.5 flex flex-1 flex-col px-1.5 pb-1.5">
        {(nombreCoop || ubicacion) && (
          <p className="flex min-w-0 items-center gap-1 text-[10px] text-muted-foreground">
            {nombreCoop && <span className="min-w-0 truncate">{nombreCoop}</span>}
            {verificado && (
              <BadgeCheck
                className="size-3 shrink-0 text-success"
                aria-label="Vendedor verificado"
              />
            )}
            {ubicacion && (
              <>
                <span aria-hidden="true">·</span>
                <MapPin className="size-3 shrink-0" aria-hidden="true" />
                <span className="min-w-0 truncate">{ubicacion}</span>
              </>
            )}
          </p>
        )}

        <h3 className="mt-1 line-clamp-2 text-[0.92rem] font-semibold leading-snug tracking-[-0.01em]">
          <Link
            href={`/producto?slug=${producto.slug}`}
            className="underline-offset-4 hover:underline"
          >
            {producto.nombre}
          </Link>
        </h3>

        {valoracion && (
          <div className="mt-1 flex items-center gap-1">
            <RatingStars valor={valoracion.promedio} />
            <span className="text-[10px] font-medium tabular-nums text-muted-foreground">
              {valoracion.promedio.toFixed(1)}
            </span>
            <span className="text-[10px] text-muted-foreground">
              ({valoracion.count})
            </span>
          </div>
        )}

        <div className="mt-auto pt-1.5">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <p className="font-mono text-base font-semibold tabular-nums">
              {formatoPrecioCup(producto.precio_cup)}
            </p>
            {mostrarPrecioAnterior && (
              <p className="text-[11px] text-muted-foreground line-through">
                {formatoPrecioCup(precioAnterior)}
              </p>
            )}
          </div>

          {detalles.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[10px] text-muted-foreground">
              {condicion && (
                <span className="inline-flex items-center gap-0.5">
                  <Package className="size-3 shrink-0" aria-hidden="true" />
                  {condicion}
                </span>
              )}
              {envio && (
                <span className="inline-flex items-center gap-0.5">
                  <Truck className="size-3 shrink-0" aria-hidden="true" />
                  Envío
                </span>
              )}
              {garantia && (
                <span className="inline-flex items-center gap-0.5">
                  <ShieldCheck className="size-3 shrink-0" aria-hidden="true" />
                  {garantia}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
