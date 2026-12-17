"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/product-card";
import { PortadaOptin } from "@/components/portada-optin";
import { Container, Section, SectionHeader } from "@/components/ui/layout";
import { useInicio } from "@/lib/catalogo";
import { precioProducto } from "@/lib/precio";
import { SECTOR_LABELS } from "@/lib/perfil-opciones";

const PASOS = [
  {
    titulo: "Explora a tu ritmo",
    texto: "Busca por sector, provincia y precio. Guarda tus favoritos y arma tu pedido desde el catálogo.",
  },
  {
    titulo: "Habla directo con el vendedor",
    texto: "Envía tu pedido por WhatsApp y acuerda pago y entrega sin intermediarios.",
  },
  {
    titulo: "¿Vendes? Publica tu catálogo",
    texto: "Crea tu cuenta, sube fotos y recibe pedidos directos. Tú decides qué productos mantener activos.",
  },
];

const VENTAJAS = [
  {
    titulo: "Compra sin vueltas",
    texto: "Encuentra lo que buscas, guarda favoritos y prepara tu pedido desde el catálogo.",
  },
  {
    titulo: "Control para ambos",
    texto: "Tú eliges qué comprar; si vendes, mantienes tus productos publicados hasta que decidas quitarlos.",
  },
  {
    titulo: "Trato directo",
    texto: "Comprador y vendedor hablan por WhatsApp. Sin intermediarios ni pasos extra.",
  },
  {
    titulo: "Funciona sin señal",
    texto: "Consulta el catálogo guardado y sigue preparando tu pedido; se actualiza al volver la conexión.",
  },
];

export default function Home() {
  const {
    portada: paginaPortada,
    vendedores,
    sectores,
    totalVendedores,
    totalProductos,
    cargando,
    barajando,
    barajar,
  } = useInicio(9);
  const [turno, setTurno] = useState(0);

  const descubiertos = paginaPortada.productos;
  const portada = descubiertos[0] ?? null;
  const productosDescubrir = descubiertos.slice(1, 9);
  const portadaCoop = portada
    ? paginaPortada.cooperativas.get(portada.vendedor_id) ?? null
    : null;
  const portadaFoto = portada
    ? paginaPortada.fotosPorProducto.get(portada.id)?.card ?? null
    : null;

  async function verOtros() {
    await barajar();
    setTurno((actual) => actual + 1);
  }

  if (cargando) {
    return (
      <Container className="py-20">
        <div className="h-80 animate-pulse rounded-2xl bg-muted" />
        <p className="mt-4 text-sm text-muted-foreground">Cargando catálogo…</p>
      </Container>
    );
  }

  return (
    <>
      <section className="px-3 pt-4 sm:px-4">
        <div className="mx-auto max-w-[1200px] overflow-hidden rounded-[2rem] bg-card shadow-card">
        <div className="grid gap-10 px-5 py-10 sm:px-8 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-14">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium text-muted-foreground">Mercado local · Cuba</p>
            <h1 className="mt-5 max-w-2xl text-4xl font-semibold leading-[1.03] tracking-[-0.05em] text-balance sm:text-5xl lg:text-[3.5rem]">
              Compra cerca, con precios claros, y vende directo por WhatsApp.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Pegaso reúne productos de tiendas de tu provincia. Compra y habla
              directo con el vendedor; si tienes un negocio, publica tu catálogo
              y recibe pedidos desde tu cuenta.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/productos">Ver productos</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/vender">Quiero vender</Link>
              </Button>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-2 gap-x-8 gap-y-5 rounded-2xl bg-surface-2 p-5 sm:grid-cols-3">
              <div>
                <dt className="text-xs text-muted-foreground">Vendedores</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold">{totalVendedores}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Productos</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold">{totalProductos}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Financiamiento NAE</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold">40 000 USD</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-5">
            {portada && portadaCoop ? (
              <div
                key={`${turno}-${portada.id}`}
                className="home-reveal"
                style={{ "--reveal-delay": "0ms" } as CSSProperties}
              >
                <Link
                  href={`/producto?slug=${portada.slug}`}
                  className="group relative block overflow-hidden rounded-[2rem] bg-card shadow-card transition-all hover:-translate-y-0.5 hover:shadow-premium"
                >
                  <PortadaOptin
                    temaId="generica"
                    hue={portada.hue ?? 82}
                    nombre={portada.nombre}
                    priorizar
                    fotoUrl={portadaFoto}
                    className="aspect-[4/5] sm:aspect-[4/3] lg:aspect-[4/5]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-5 pt-16 text-white">
                    <p className="text-xs font-medium text-white/75">{portadaCoop.nombre}</p>
                    <div className="mt-1 flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-lg font-semibold leading-snug">{portada.nombre}</p>
                        <p className="mt-1 font-mono text-sm text-white/85">
                          {precioProducto(portada).texto}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium backdrop-blur-sm transition-colors group-hover:bg-white/25">
                        Ver
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              </div>
            ) : (
              <div className="flex min-h-80 flex-col justify-between rounded-[2rem] bg-surface-2 p-6">
                <div>
                  <p className="text-sm font-medium">El catálogo está empezando</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Todavía no hay productos publicados. Vuelve pronto para descubrir
                    el catálogo o, si vendes, activa tu Plan Vendedor y sé de los primeros.
                  </p>
                </div>
                <Button asChild className="mt-6 w-fit">
                  <Link href="/vender">Quiero vender</Link>
                </Button>
              </div>
            )}
          </div>
        </div>
        </div>
      </section>

      {sectores.length > 0 && (
        <div>
          <Container className="flex gap-2 overflow-x-auto py-5 no-scrollbar">
            <Link href="/productos" className="shrink-0 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
              Todo
            </Link>
            {sectores.map((s) => (
              <Link
                key={s}
                href={`/productos?sector=${encodeURIComponent(s)}`}
                className="shrink-0 rounded-full bg-card px-4 py-2 text-sm text-muted-foreground shadow-card transition-colors hover:text-foreground"
              >
                {etiquetaSector(s)}
              </Link>
            ))}
          </Container>
        </div>
      )}

      <Section bordered={false}>
        <SectionHeader
          title="Productos para descubrir"
          description="Una selección al azar del catálogo. Pulsa «Ver otros» para descubrir algo nuevo."
          href="/productos"
          hrefLabel="Ver catálogo"
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void verOtros()}
              disabled={barajando || totalProductos <= 1}
            >
              {barajando ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Shuffle className="size-3.5" aria-hidden="true" />
              )}
              {barajando ? "Buscando…" : "Ver otros"}
            </Button>
          }
        />
        {descubiertos.length > 1 ? (
          <div
            key={turno}
            className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-6 lg:grid-cols-4"
          >
            {productosDescubrir.map((producto, i) => (
              <div
                key={producto.id}
                className="home-reveal h-full"
                style={
                  {
                    "--reveal-delay": `${70 + i * 55}ms`,
                  } as CSSProperties
                }
              >
                <ProductCard
                  producto={producto}
                  cooperativa={paginaPortada.cooperativas.get(producto.vendedor_id) ?? null}
                  fotoUrl={paginaPortada.fotosPorProducto.get(producto.id)?.thumb ?? null}
                  className="h-full"
                />
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-8 rounded-3xl bg-surface-2 p-10 text-center text-sm text-muted-foreground">
            {descubiertos.length === 1
              ? "Por ahora solo hay un producto publicado. Vuelve pronto para descubrir más o, si vendes, publica tu catálogo."
              : "Aún no hay productos publicados. Vuelve pronto o, si vendes, abre tu tienda."}
          </p>
        )}
      </Section>

      <Section>
        <SectionHeader
          title="Por qué usar Pegaso"
          description="Pensada para comprar y vender con calma, incluso con poca conexión."
        />
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {VENTAJAS.map((v) => (
            <div key={v.titulo} className="rounded-3xl bg-card p-5 shadow-card">
              <p className="font-medium">{v.titulo}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{v.texto}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section>
        <SectionHeader
          title="Cómo funciona"
          description="Compra directo o empieza a vender en pocos pasos."
          href="/como-usar"
          hrefLabel="Ver guía"
        />
        <div className="mt-8 grid gap-8 sm:grid-cols-3 sm:gap-10">
          {PASOS.map((paso, i) => (
            <div key={paso.titulo} className="border-t border-border-subtle pt-5">
              <span className="font-mono text-xs font-medium text-primary">0{i + 1}</span>
              <h3 className="mt-3 text-lg font-semibold">{paso.titulo}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{paso.texto}</p>
            </div>
          ))}
        </div>
      </Section>

      {vendedores.length > 0 && (
        <Section>
          <SectionHeader
            title="Vendedores"
            description="Tiendas que ya publican en el catálogo."
            href="/vendedores"
            hrefLabel="Ver directorio"
          />
          <div className="mt-6 grid gap-2">
            {vendedores.map((c) => (
              <Link
                key={c.id}
                href={`/vendedor?slug=${c.slug}`}
                className="group flex items-center gap-4 rounded-2xl bg-card p-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-premium"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-base font-semibold text-accent-foreground">
                  {c.nombre.charAt(0)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{c.nombre}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {c.municipio}, {c.provincia}
                  </span>
                </span>
                <span className="hidden text-sm text-muted-foreground sm:block">
                  {c.productosCount ?? 0} productos
                </span>
                <ArrowRight
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </Section>
      )}

      <section className="px-3 py-4 sm:px-4">
        <Container className="relative flex flex-col gap-6 overflow-hidden rounded-[2rem] border border-primary/15 bg-card px-6 py-12 shadow-premium sm:flex-row sm:items-end sm:justify-between sm:px-10 sm:py-14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(120% 140% at 100% 0%, color-mix(in oklab, var(--color-primary) 16%, transparent), transparent 62%)",
            }}
          />
          <div className="relative max-w-xl">
            <h2 className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
              ¿Tienes un negocio? Empieza hoy.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Publica tus productos, recibe pedidos por WhatsApp y activa tu
              Plan Vendedor desde tu cuenta.
            </p>
          </div>
          <Button asChild size="lg" className="relative w-fit">
            <Link href="/vender">Quiero vender</Link>
          </Button>
        </Container>
      </section>
    </>
  );
}

function etiquetaSector(sector: string): string {
  return SECTOR_LABELS[sector] ?? sector;
}
