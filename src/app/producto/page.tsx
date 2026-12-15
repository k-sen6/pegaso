"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { Suspense, useEffect, useRef, useState, type CSSProperties } from "react";
import { useSearchParams } from "next/navigation";
import { useProducto, useRelacionados } from "@/lib/catalogo";
import {
  BadgeCheck,
  ChevronLeft,
  MapPin,
  MessageCircle,
  Package,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { FotoFicha } from "@/components/foto-ficha";
import { BotonWhatsApp } from "@/components/boton-whatsapp";
import { ProductCard } from "@/components/product-card";
import { ProductTags } from "@/components/product-tags";
import { RatingStars } from "@/components/rating-stars";
import { VerificacionBadge } from "@/components/coop-card";
import { AddToCart } from "@/components/carrito/add-to-cart";
import { FavoriteButton } from "@/components/favorite-button";
import { Container } from "@/components/ui/layout";
import { precioProducto } from "@/lib/precio";
import { SECTOR_LABELS } from "@/lib/perfil-opciones";
import {
  condicionTexto,
  etiquetasProducto,
  garantiaTexto,
  valoracionProducto,
} from "@/lib/producto-presentacion";
import { enlaceMapa, mensajeProducto, formatearTelefono } from "@/lib/whatsapp";

export default function PaginaFichaProducto() {
  return (
    <Suspense
      fallback={
        <Container className="py-16 text-center">
          <p className="text-muted-foreground">Cargando producto…</p>
        </Container>
      }
    >
      <FichaProducto />
    </Suspense>
  );
}

function FichaProducto() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug") ?? "";
  const slugAnterior = useRef<string | null>(null);

  useEffect(() => {
    if (slugAnterior.current !== null && slugAnterior.current !== slug) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
    slugAnterior.current = slug;
  }, [slug]);

  const { detalle, noEncontrado } = useProducto(slug);
  const producto = detalle?.producto ?? null;
  const v = detalle?.cooperativa ?? null;
  const foto = detalle?.foto ?? null;
  const relacionadosPagina = useRelacionados(
    producto?.vendedor_id ?? null,
    producto?.id ?? null,
    4
  );
  const relacionados = relacionadosPagina.pagina.productos;
  const etiquetas = producto ? etiquetasProducto(producto, 4) : [];
  const valoracion = producto ? valoracionProducto(producto) : null;
  const condicion = producto ? condicionTexto(producto.condicion) : null;
  const envio = producto ? Boolean(producto.envio_disponible) : false;
  const garantia = producto ? garantiaTexto(producto.garantia_dias) : null;
  const barraCompraRef = useRef<HTMLDivElement>(null);
  const [barraAlto, setBarraAlto] = useState(0);

  useEffect(() => {
    const barra = barraCompraRef.current;
    if (!barra) {
      setBarraAlto(0);
      return;
    }

    const medir = () => setBarraAlto(Math.ceil(barra.getBoundingClientRect().height));
    medir();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", medir);
      return () => window.removeEventListener("resize", medir);
    }

    const observador = new ResizeObserver(medir);
    observador.observe(barra);
    return () => observador.disconnect();
  }, [producto?.id]);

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
          {noEncontrado ? "Este producto ya no está disponible." : "Cargando producto…"}
        </p>
      </Container>
    );
  }

  const p = producto;
  const precio = precioProducto(p);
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
    moneda: precio.moneda,
    precio: precio.valor,
  });

  return (
    <Container
      className="producto-ficha pt-6 sm:pt-10"
      style={{ "--barra-fija": `${barraAlto}px` } as CSSProperties}
    >
      <Link
        href="/productos"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        Productos
      </Link>

      <div className="mt-5 grid gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <FotoFicha producto={p} foto={foto ?? undefined} />
        </div>

        <div className="lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm text-muted-foreground">{etiquetaSector(p.sector)}</p>
              {v && <VerificacionBadge verificacion={v.verificacion} />}
            </div>
            <FavoriteButton productoId={p.id} nombre={p.nombre} size="lg" />
          </div>
          {etiquetas.length > 0 && (
            <ProductTags etiquetas={etiquetas} size="md" className="mt-3" />
          )}
          <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-[-0.035em] sm:text-4xl">
            {p.nombre}
          </h1>
          <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <p className="font-mono text-3xl font-semibold">
              {precio.texto}
            </p>
            {precio.textoAnterior && (
              <p className="font-mono text-base text-muted-foreground line-through">
                {precio.textoAnterior}
              </p>
            )}
          </div>
          {valoracion && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <RatingStars valor={valoracion.promedio} size="md" />
              <span className="font-medium tabular-nums text-foreground">
                {valoracion.promedio.toFixed(1)}
              </span>
              <span>
                {valoracion.count}{" "}
                {valoracion.count === 1 ? "valoración" : "valoraciones"}
              </span>
            </div>
          )}
          <p className="mt-4 text-pretty text-sm leading-relaxed text-muted-foreground sm:text-base">
            {p.descripcion}
          </p>
          {(condicion || envio || garantia) && (
            <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted-foreground">
              {condicion && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5">
                  <Package className="size-3.5" aria-hidden="true" />
                  {condicion}
                </span>
              )}
              {envio && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5">
                  <Truck className="size-3.5" aria-hidden="true" />
                  Envío disponible
                </span>
              )}
              {garantia && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  {garantia}
                </span>
              )}
            </div>
          )}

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

          <div className="mt-4 rounded-2xl bg-surface-2 p-4 text-xs leading-relaxed text-muted-foreground">
            <p className="font-medium text-foreground">Cómo comprar</p>
            <p className="mt-1">1) Añade al carrito o escribe por WhatsApp. 2) Acorda pago y entrega con {v?.nombre ?? "el vendedor"}. 3) Pegaso no cobra comisiones.</p>
          </div>

          <div className="mt-8 rounded-3xl bg-surface-2 p-5">
            <p className="text-xs font-medium text-muted-foreground">Vendido por</p>
            {v ? (
              <>
                <Link
                  href={`/vendedor?slug=${v.slug}`}
                  className="mt-2 flex items-start justify-between gap-3"
                >
                  <span className="flex min-w-0 items-start gap-3">
                    <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-accent text-lg font-semibold text-accent-foreground">
                      {v.foto_url ? (
                        <img
                          src={v.foto_url}
                          alt=""
                          loading="lazy"
                          className="size-full object-cover"
                        />
                      ) : (
                        v.nombre.charAt(0)
                      )}
                    </span>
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

      <div
        ref={barraCompraRef}
        aria-label="Comprar producto"
        className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-40 md:bottom-[calc(env(safe-area-inset-bottom)+1rem)] lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-center gap-2 rounded-2xl bg-card/95 p-2 shadow-float ring-1 ring-border-subtle backdrop-blur-xl">
          <div className="min-w-0 flex-1 pl-2">
            <p className="truncate text-[11px] text-muted-foreground">{p.nombre}</p>
            <p className="font-mono text-sm font-semibold">{precio.texto}</p>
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
                cooperativa={relacionadosPagina.pagina.cooperativas.get(r.vendedor_id) ?? v}
                fotoUrl={relacionadosPagina.pagina.fotosPorProducto.get(r.id)?.thumb ?? null}
              />
            ))}
          </div>
        </section>
      )}
    </Container>
  );
}

function etiquetaSector(sector: string): string {
  return SECTOR_LABELS[sector] ?? sector;
}
