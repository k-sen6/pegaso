"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/product-card";
import { PortadaOptin } from "@/components/portada-optin";
import { Container, Section, SectionHeader } from "@/components/ui/layout";
import { useCatalogoVivo } from "@/lib/catalogo";
import { formatoPrecioCup } from "@/lib/precio";

const PASOS = [
  {
    titulo: "Crea tu tienda",
    texto: "Registra tu negocio, sube fotos y fija tus precios. Tus productos quedan publicados hasta que tú decidas quitarlos.",
  },
  {
    titulo: "Te descubren",
    texto: "Los compradores buscan por sector, provincia y precio, y preparan un pedido desde el catálogo.",
  },
  {
    titulo: "Recibes el pedido",
    texto: "El pedido llega por WhatsApp. Hablas con el cliente y acuerdas pago y entrega directamente.",
  },
];

const VENTAJAS = [
  {
    titulo: "Control total",
    texto: "Tus productos se quedan en tu catálogo hasta que tú los elimines o los pauses.",
  },
  {
    titulo: "Rápida y ligera",
    texto: "Pensada para cargar bien incluso con conexiones lentas y datos limitados.",
  },
  {
    titulo: "Pedido directo",
    texto: "El comprador te escribe por WhatsApp. Sin intermediarios ni pasos extra.",
  },
  {
    titulo: "Funciona sin señal",
    texto: "Puedes revisar y preparar tu catálogo sin conexión; se sincroniza al volver.",
  },
];

export default function Home() {
  const { productos, cooperativas, fotosPorProducto, vivo } = useCatalogoVivo();

  const destacados = productos
    .filter((p) => p.destacado)
    .concat(productos.filter((p) => !p.destacado))
    .slice(0, 4);

  const vendedoresVisibles = Array.from(cooperativas.values()).filter(
    (c) => c.verificacion !== "rechazado"
  );
  const vendedores = vendedoresVisibles.slice(0, 5);

  const portada = destacados[0] ?? null;
  const portadaCoop = portada ? cooperativas.get(portada.vendedor_id) ?? null : null;
  const portadaFoto = portada ? fotosPorProducto.get(portada.id)?.card ?? null : null;

  const sectores = Array.from(
    new Set(productos.map((p) => p.sector).filter(Boolean))
  ).slice(0, 6);

  if (!vivo) {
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
              Compra y vende cerca, con precios claros y pago directo.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Pegaso reúne tiendas y productos de tu provincia. Publica tu catálogo,
              recibe pedidos directos y mantén el control de tu negocio.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/productos">Ver productos</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/registro">Abrir mi tienda</Link>
              </Button>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-2 gap-x-8 gap-y-5 rounded-2xl bg-surface-2 p-5 sm:grid-cols-3">
              <div>
                <dt className="text-xs text-muted-foreground">Vendedores</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold">{vendedoresVisibles.length}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Productos</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold">{productos.length}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Financiamiento NAE</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold">40 000 USD</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-5">
            {portada && portadaCoop ? (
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
                        {formatoPrecioCup(portada.precio_cup)}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium backdrop-blur-sm transition-colors group-hover:bg-white/25">
                      Ver
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>
            ) : (
              <div className="flex min-h-80 flex-col justify-between rounded-[2rem] bg-surface-2 p-6">
                <div>
                  <p className="text-sm font-medium">El catálogo está empezando</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Todavía no hay productos publicados. Si tienes un negocio, puedes
                    abrir tu tienda y ser de los primeros.
                  </p>
                </div>
                <Button asChild className="mt-6 w-fit">
                  <Link href="/registro">Crear mi cuenta</Link>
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
          title="Productos recientes"
          description="Lo último publicado por vendedores de la plataforma."
          href="/productos"
          hrefLabel="Ver catálogo"
        />
        {destacados.length > 0 ? (
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-6 lg:grid-cols-4">
            {destacados.map((producto) => (
              <ProductCard
                key={producto.id}
                producto={producto}
                cooperativa={cooperativas.get(producto.vendedor_id) ?? null}
                fotoUrl={fotosPorProducto.get(producto.id)?.thumb ?? null}
              />
            ))}
          </div>
        ) : (
          <p className="mt-8 rounded-3xl bg-surface-2 p-10 text-center text-sm text-muted-foreground">
            Aún no hay productos publicados. Vuelve pronto o abre tu tienda.
          </p>
        )}
      </Section>

      <Section>
        <SectionHeader
          title="Por qué usar Pegaso"
          description="Hecha para vender con calma, incluso con poca conexión."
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
          description="Tres pasos simples para empezar a vender."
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
            description="Tiendas que ya publican en Pegaso."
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
              Publica tus productos, recibe pedidos por WhatsApp y solicita
              financiamiento NAE desde tu cuenta.
            </p>
          </div>
          <Button asChild size="lg" className="relative w-fit">
            <Link href="/registro">Registrar mi negocio</Link>
          </Button>
        </Container>
      </section>
    </>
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
