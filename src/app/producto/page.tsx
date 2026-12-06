"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Producto } from "@/lib/catalogo";
import { useCatalogoVivo } from "@/lib/catalogo";
import { BadgeCheck, ChevronLeft, MapPin, MessageCircle } from "lucide-react";
import { FotoFicha } from "@/components/foto-ficha";
import { BotonWhatsApp } from "@/components/boton-whatsapp";
import { ProductCard } from "@/components/product-card";
import { VerificacionBadge } from "@/components/coop-card";
import { AddToCart } from "@/components/carrito/add-to-cart";
import { Container } from "@/components/ui/layout";
import { formatoPrecioCup } from "@/lib/precio";
import { enlaceMapa, mensajeProducto, formatearTelefono } from "@/lib/whatsapp";

export default function FichaProducto() {
  const [slug, setSlug] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setSlug(params.get("slug") ?? "");
  }, []);

  const { productos, cooperativas, fotosPorProducto, vivo } = useCatalogoVivo();
  const producto = useMemo(
    () => productos.find((p) => p.slug === slug) ?? null,
    [productos, slug]
  );
  const v = producto ? cooperativas.get(producto.vendedor_id) ?? null : null;
  const foto = producto ? fotosPorProducto.get(producto.id) : undefined;
  const relacionados = useMemo(() => {
    if (!producto) return [] as Producto[];
    return productos
      .filter((r) => r.vendedor_id === producto.vendedor_id && r.id !== producto.id)
      .sort((a, b) => Number(b.destacado) - Number(a.destacado))
      .slice(0, 4);
  }, [productos, producto]);

  if (!slug) {
    return (
      <Container className="py-16 text-center">
        <p className="text-muted-foreground">Producto no especificado.</p>
      </Container>
    );
  }

  if (!producto) {
    return (
      <Container className="py-16 text-center">
        <p className="text-muted-foreground">
          {vivo ? "Este producto ya no está disponible." : "Cargando producto…"}
        </p>
      </Container>
    );
  }

  const p = producto;
  const mapa = v
    ? enlaceMapa({
        direccion: v.direccion,
        municipio: v.municipio,
        provincia: v.provincia,
        lat: v.lat,
        lng: v.lng,
      })
    : null;
  const mensaje = mensajeProducto({
    vendedor: v?.nombre,
    producto: p.nombre,
    precioCup: p.precio_cup,
  });

  return (
    <Container className="py-6 pb-36 sm:py-10 lg:pb-10">
      <Link
        href="/productos"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        Productos
      </Link>

      <div className="mt-5 grid gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <FotoFicha producto={p} foto={foto} />
        </div>

        <div className="lg:col-span-5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm text-muted-foreground">{etiquetaSector(p.sector)}</p>
            {v && <VerificacionBadge verificacion={v.verificacion} />}
          </div>
          <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-[-0.035em] sm:text-4xl">
            {p.nombre}
          </h1>
          <p className="mt-4 font-mono text-3xl font-semibold">{formatoPrecioCup(p.precio_cup)}</p>
          <p className="mt-4 text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
            {p.descripcion}
          </p>

          <div className="mt-6 hidden gap-2 lg:grid">
            <AddToCart
              producto={p}
              cooperativa={v}
              fotoUrl={foto?.card ?? foto?.thumb ?? null}
              size="lg"
              className="w-full"
            />
            <BotonWhatsApp
              telefono={v?.telefono}
              mensaje={mensaje}
              variant="outline"
              className="w-full"
            />
          </div>

          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            El pago y la entrega se acuerdan directo con el vendedor. Pegaso no
            cobra comisiones.
          </p>

          <div className="mt-8 rounded-3xl bg-surface-2 p-5">
            <p className="text-xs font-medium text-muted-foreground">Vendido por</p>
            {v ? (
              <>
                <Link
                  href={`/vendedor?slug=${v.slug}`}
                  className="mt-2 flex items-start justify-between gap-3"
                >
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 font-medium">
                      {v.nombre}
                      {v.verificacion === "verificado" && (
                        <BadgeCheck className="size-4 text-success" aria-label="Verificado" />
                      )}
                    </span>
                    <span className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                      {v.municipio}, {v.provincia}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-medium text-primary">Ver tienda</span>
                </Link>

                <dl className="mt-5 grid gap-3 text-sm">
                  {v.direccion && (
                    <div className="flex justify-between gap-4 border-t border-border-subtle pt-3">
                      <dt className="text-muted-foreground">Recogida</dt>
                      <dd className="text-right">{v.direccion}</dd>
                    </div>
                  )}
                  {v.telefono && (
                    <div className="flex justify-between gap-4 border-t border-border-subtle pt-3">
                      <dt className="text-muted-foreground">WhatsApp</dt>
                      <dd className="font-mono text-right">{formatearTelefono(v.telefono)}</dd>
                    </div>
                  )}
                  {mapa && (
                    <div className="flex justify-between gap-4 border-t border-border-subtle pt-3">
                      <dt className="text-muted-foreground">Ubicación</dt>
                      <dd>
                        <a
                          href={mapa}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                          <MapPin className="size-3.5" aria-hidden="true" />
                          Ver mapa
                        </a>
                      </dd>
                    </div>
                  )}
                </dl>
              </>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">Vendedor no disponible.</p>
            )}
          </div>

          <div className="mt-6 flex items-start gap-2 border-t border-border-subtle pt-4 text-xs leading-relaxed text-muted-foreground">
            <MessageCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>
              Puedes escribirle directo si tienes dudas antes de añadir el producto
              al carrito.
            </p>
          </div>
        </div>
      </div>

      <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-40 lg:hidden">
        <div className="mx-auto flex max-w-md items-center gap-2 rounded-2xl bg-card/95 p-2 shadow-float ring-1 ring-border-subtle backdrop-blur-xl">
          <div className="min-w-0 flex-1 pl-2">
            <p className="truncate text-[11px] text-muted-foreground">{p.nombre}</p>
            <p className="font-mono text-sm font-semibold">{formatoPrecioCup(p.precio_cup)}</p>
          </div>
          <BotonWhatsApp telefono={v?.telefono} mensaje={mensaje} compacto />
          <AddToCart
            producto={p}
            cooperativa={v}
            fotoUrl={foto?.card ?? foto?.thumb ?? null}
            label="Añadir"
            className="h-11 px-4"
          />
        </div>
      </div>

      {relacionados.length > 0 && (
        <section className="mt-14 border-t border-border-subtle pt-8" aria-labelledby="relacionados">
          <div className="flex items-end justify-between gap-3">
            <h2 id="relacionados" className="text-xl font-semibold tracking-tight">
              Más de {v?.nombre ?? "este vendedor"}
            </h2>
            <Link
              href={`/vendedor?slug=${v?.slug ?? slug}`}
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Ver tienda
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {relacionados.map((r) => (
              <ProductCard
                key={r.id}
                producto={r}
                cooperativa={v}
                fotoUrl={fotosPorProducto.get(r.id)?.thumb ?? null}
              />
            ))}
          </div>
        </section>
      )}
    </Container>
  );
}

function etiquetaSector(sector: string): string {
  const mapa: Record<string, string> = {
    agroalimentario: "Agroalimentario",
    textil: "Textil",
    artesania: "Artesanía",
    servicios: "Servicios",
    tic: "TIC",
  };
  return mapa[sector] ?? sector;
}
