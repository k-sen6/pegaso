/* eslint-disable @next/next/no-img-element */
"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { MapPin, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/product-card";
import { VerificacionBadge } from "@/components/coop-card";
import { BotonWhatsApp } from "@/components/boton-whatsapp";
import { Container } from "@/components/ui/layout";
import { useVendedor } from "@/lib/catalogo";
import { enlaceMapa, formatearTelefono, mensajeTienda } from "@/lib/whatsapp";
import { SECTOR_LABELS } from "@/lib/perfil-opciones";

export default function PaginaVendedor() {
  return (
    <Suspense
      fallback={
        <Container className="py-16 text-center">
          <p className="text-muted-foreground">Cargando vendedor…</p>
        </Container>
      }
    >
      <VendedorClient />
    </Suspense>
  );
}

function VendedorClient() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug") ?? "";
  const slugAnterior = useRef<string | null>(null);

  useEffect(() => {
    if (slugAnterior.current !== null && slugAnterior.current !== slug) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
    slugAnterior.current = slug;
  }, [slug]);

  const { cooperativa, pagina, cargando } = useVendedor(slug);
  const productosVendedor = pagina.productos;

  if (!slug) {
    return (
      <Container className="py-16 text-center">
        <p className="text-muted-foreground">Vendedor no especificado.</p>
      </Container>
    );
  }

  if (!cooperativa) {
    return (
      <Container className="py-16 text-center">
        <p className="text-muted-foreground">
          {cargando ? "Cargando vendedor…" : "Este vendedor no está disponible."}
        </p>
      </Container>
    );
  }

  const c = cooperativa;
  const mapa = enlaceMapa({
    direccion: c.direccion,
    municipio: c.municipio,
    provincia: c.provincia,
    lat: c.lat,
    lng: c.lng,
  });

  return (
    <Container className="py-8 sm:py-12">
      <header className="grid gap-8 rounded-3xl bg-card p-6 shadow-card lg:grid-cols-12 lg:items-end sm:p-8">
        <div className="lg:col-span-8">
          <div className="flex flex-wrap items-center gap-4">
            <span className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-accent text-2xl font-semibold text-accent-foreground shadow-card">
              {c.foto_url ? (
                <img
                  src={c.foto_url}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                c.nombre.charAt(0)
              )}
            </span>
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <h1 className="text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">{c.nombre}</h1>
              <VerificacionBadge verificacion={c.verificacion} />
            </div>
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden="true" />
              {c.municipio}, {c.provincia}
            </span>
            <span>{etiquetaSector(c.sector)}</span>
            {c.telefono && (
              <span className="inline-flex items-center gap-1">
                <MessageCircle className="size-3.5" aria-hidden="true" />
                {formatearTelefono(c.telefono)}
              </span>
            )}
          </p>
          <p className="mt-4 max-w-2xl text-pretty leading-relaxed text-muted-foreground">
            {c.descripcion}
          </p>
          {c.direccion && (
            <p className="mt-3 text-sm text-muted-foreground">Recogida: {c.direccion}</p>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-6 lg:col-span-4 lg:justify-items-end">
          <div>
            <dt className="text-xs text-muted-foreground">Productos</dt>
            <dd className="mt-1 font-mono text-2xl font-semibold">{pagina.total}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Sector</dt>
            <dd className="mt-1 text-sm font-medium">{etiquetaSector(c.sector)}</dd>
          </div>
        </dl>
      </header>

      {productosVendedor.length > 0 ? (
        <section className="mt-10" aria-labelledby="productos-vendedor">
          <div className="flex items-end justify-between gap-3">
            <h2 id="productos-vendedor" className="text-xl font-semibold tracking-tight">
              Productos
            </h2>
            <Link
              href="/productos"
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Ver catálogo
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {productosVendedor.map((p) => (
              <ProductCard
                key={p.id}
                producto={p}
                cooperativa={c}
                fotoUrl={pagina.fotosPorProducto.get(p.id)?.thumb ?? null}
              />
            ))}
          </div>
        </section>
      ) : (
        <p className="mt-10 rounded-3xl bg-surface-2 p-10 text-center text-sm text-muted-foreground">
          Este vendedor todavía no publicó productos.
        </p>
      )}

      <section className="mt-8 grid gap-6 rounded-3xl bg-surface-2 p-6 sm:grid-cols-2 sm:items-center sm:p-8">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Contactar con la tienda</h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            Sin cuentas ni comisiones. Acuerda disponibilidad, pago y entrega directamente con {c.nombre}.
          </p>
          <p className="mt-2 text-xs text-muted-foreground">Tip: guarda productos en favoritos y comparte este enlace con tus clientes.</p>
        </div>
        <div className="grid gap-2 sm:justify-self-end sm:grid-cols-2">
          <BotonWhatsApp
            telefono={c.telefono}
            mensaje={mensajeTienda({ vendedor: c.nombre })}
            className="w-full"
          />
          {mapa ? (
            <Button asChild variant="outline" size="lg" className="w-full">
              <a href={mapa} target="_blank" rel="noopener noreferrer">
                <MapPin className="size-4" aria-hidden="true" />
                Cómo llegar
              </a>
            </Button>
          ) : (
            <Button asChild variant="outline" size="lg" className="w-full">
              <Link href="/productos">Ver otros productos</Link>
            </Button>
          )}
        </div>
      </section>
    </Container>
  );
}

function etiquetaSector(sector: string): string {
  return SECTOR_LABELS[sector] ?? sector;
}
