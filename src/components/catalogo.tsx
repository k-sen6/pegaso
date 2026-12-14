"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpDown, Search, SlidersHorizontal, X } from "lucide-react";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { ProductCard } from "@/components/product-card";
import { EmptyState } from "@/components/empty-state";
import {
  usePaginaCatalogo,
  useProvincias,
  type OrdenCatalogo,
  type Sector,
} from "@/lib/catalogo";
import { cn } from "cn";

type Orden = OrdenCatalogo;

const PRECIOS: { valor: string; etiqueta: string; max: number | null }[] = [
  { valor: "sin-limite", etiqueta: "Sin límite", max: null },
  { valor: "1000", etiqueta: "Hasta 1 000 CUP", max: 1_000 },
  { valor: "3000", etiqueta: "Hasta 3 000 CUP", max: 3_000 },
  { valor: "6000", etiqueta: "Hasta 6 000 CUP", max: 6_000 },
];

const ORDENES: { valor: Orden; etiqueta: string }[] = [
  { valor: "relevancia", etiqueta: "Relevancia" },
  { valor: "precio-asc", etiqueta: "Menor precio" },
  { valor: "precio-desc", etiqueta: "Mayor precio" },
  { valor: "nombre", etiqueta: "Nombre A–Z" },
];

const SECTORES: { valor: string; etiqueta: string }[] = [
  { valor: "todos", etiqueta: "Todos" },
  { valor: "agroalimentario", etiqueta: "Agroalimentario" },
  { valor: "textil", etiqueta: "Textil" },
  { valor: "artesania", etiqueta: "Artesanía" },
  { valor: "servicios", etiqueta: "Servicios" },
  { valor: "tic", etiqueta: "TIC" },
];

function GrupoFiltro({
  titulo,
  opciones,
  activo,
  alCambiar,
}: {
  titulo: string;
  opciones: { valor: string; etiqueta: string }[];
  activo: string;
  alCambiar: (v: string) => void;
}) {
  return (
    <section>
      <h3 className="mb-2.5 text-sm font-semibold tracking-[-0.01em]">{titulo}</h3>
      <div className="flex flex-wrap gap-2">
        {opciones.map((op) => (
          <button
            key={op.valor}
            type="button"
            onClick={() => alCambiar(op.valor)}
            aria-pressed={activo === op.valor}
            className={cn(
              "min-h-10 rounded-full px-3.5 py-2 text-sm transition-colors",
              activo === op.valor
                ? "bg-primary font-medium text-primary-foreground shadow-card"
                : "bg-surface-2 text-muted-foreground hover:bg-surface-3 hover:text-foreground"
            )}
          >
            {op.etiqueta}
          </button>
        ))}
      </div>
    </section>
  );
}

function ChipActivo({ etiqueta, onQuitar }: { etiqueta: string; onQuitar: () => void }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent py-1 pl-3 pr-1 text-xs font-medium text-accent-foreground">
      {etiqueta}
      <button
        type="button"
        onClick={onQuitar}
        aria-label={`Quitar filtro ${etiqueta}`}
        className="grid size-7 place-items-center rounded-full transition-colors hover:bg-black/10 dark:hover:bg-white/10"
      >
        <X className="size-3.5" aria-hidden="true" />
      </button>
    </span>
  );
}

export function Catalogo() {
  const [texto, setTexto] = useState("");
  const [sector, setSector] = useState<"todos" | Sector>("todos");
  const [provincia, setProvincia] = useState("todas");
  const [precioMax, setPrecioMax] = useState<null | number>(null);
  const [orden, setOrden] = useState<Orden>("relevancia");
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);
  const [sectorBorrador, setSectorBorrador] = useState<"todos" | Sector>("todos");
  const [provinciaBorrador, setProvinciaBorrador] = useState("todas");
  const [precioBorrador, setPrecioBorrador] = useState<null | number>(null);
  const [ordenBorrador, setOrdenBorrador] = useState<Orden>("relevancia");
  const [textoDebounced, setTextoDebounced] = useState("");
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const { pagina, cargando, cargandoMas, error, hayMas, cargarMas } =
    usePaginaCatalogo({
      q: textoDebounced,
      sector,
      provincia,
      precioMax,
      orden,
    });
  const { provincias } = useProvincias();
  const listados = pagina.productos;
  const total = pagina.total;

  useEffect(() => {
    const id = window.setTimeout(() => setTextoDebounced(texto), 250);
    return () => window.clearTimeout(id);
  }, [texto]);

  useEffect(() => {
    const nodo = sentinelRef.current;
    if (!nodo || !hayMas) return;
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas[0]?.isIntersecting) void cargarMas();
      },
      { rootMargin: "600px 0px" }
    );
    observador.observe(nodo);
    return () => observador.disconnect();
  }, [hayMas, cargarMas]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get("sector");
    if (s) setSector(s);
    const p = params.get("provincia");
    if (p) setProvincia(p);
  }, []);

  const filtrosActivos =
    Number(sector !== "todos") + Number(provincia !== "todas") + Number(precioMax !== null);
  const hayFiltros =
    Boolean(texto) ||
    filtrosActivos > 0 ||
    orden !== "relevancia";

  const etiquetaSector = SECTORES.find((s) => s.valor === sector)?.etiqueta ?? sector;
  const etiquetaPrecio = PRECIOS.find((p) => p.max === precioMax)?.etiqueta;
  const etiquetaOrden = ORDENES.find((o) => o.valor === orden)?.etiqueta;

  function limpiar() {
    setTexto("");
    setSector("todos");
    setProvincia("todas");
    setPrecioMax(null);
    setOrden("relevancia");
  }

  function abrirFiltros() {
    setSectorBorrador(sector);
    setProvinciaBorrador(provincia);
    setPrecioBorrador(precioMax);
    setOrdenBorrador(orden);
    setFiltrosAbiertos(true);
  }

  function limpiarBorrador() {
    setSectorBorrador("todos");
    setProvinciaBorrador("todas");
    setPrecioBorrador(null);
    setOrdenBorrador("relevancia");
  }

  function aplicarFiltros() {
    setSector(sectorBorrador);
    setProvincia(provinciaBorrador);
    setPrecioMax(precioBorrador);
    setOrden(ordenBorrador);
    setFiltrosAbiertos(false);
  }

  return (
    <div>
      <div className="sticky top-[calc(env(safe-area-inset-top)+4.5rem)] z-30 -mx-1 bg-background/95 px-1 pb-3 pt-1 backdrop-blur-xl">
        <div className="relative">
          <Search
          className="pointer-events-none absolute left-5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Busca mango, guayabera, queso…"
          aria-label="Buscar productos"
          className="h-14 rounded-full border-border-subtle bg-card pl-12 pr-12 text-base shadow-card focus-visible:border-ring"
        />
        {texto && (
          <button
            type="button"
            onClick={() => setTexto("")}
            aria-label="Limpiar búsqueda"
            className="absolute right-2 top-1/2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-surface-2 hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={abrirFiltros}
          aria-haspopup="dialog"
          aria-expanded={filtrosAbiertos}
          className="h-11 gap-2 border-border-subtle bg-card px-4 shadow-card"
        >
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          Filtros
          {filtrosActivos > 0 && (
            <span className="grid min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-5 text-primary-foreground">
              {filtrosActivos}
            </span>
          )}
        </Button>

        <label className="relative min-w-0 flex-1">
          <ArrowUpDown
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <span className="sr-only">Ordenar resultados</span>
          <Select
            value={orden}
            onChange={(e) => setOrden(e.target.value as Orden)}
            aria-label="Ordenar resultados"
            className="h-11 w-full rounded-full border-border-subtle bg-card pl-10 pr-4 text-sm text-foreground shadow-card"
          >
            {ORDENES.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.etiqueta}
              </option>
            ))}
          </Select>
        </label>
      </div>

        {(filtrosActivos > 0 || orden !== "relevancia") && (
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {sector !== "todos" && (
              <ChipActivo etiqueta={etiquetaSector} onQuitar={() => setSector("todos")} />
            )}
            {provincia !== "todas" && (
              <ChipActivo etiqueta={provincia} onQuitar={() => setProvincia("todas")} />
            )}
            {precioMax !== null && etiquetaPrecio && (
              <ChipActivo etiqueta={etiquetaPrecio} onQuitar={() => setPrecioMax(null)} />
            )}
            {orden !== "relevancia" && etiquetaOrden && (
              <ChipActivo etiqueta={`Orden: ${etiquetaOrden}`} onQuitar={() => setOrden("relevancia")} />
            )}
          </div>
        )}
      </div>

      <div className="mt-5 flex items-baseline justify-between gap-3">
        <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
          {total} {total === 1 ? "producto" : "productos"}
          {cargando && listados.length > 0 && (
            <span className="ml-2 text-xs">Actualizando…</span>
          )}
        </p>
        {hayFiltros && (
          <button
            type="button"
            onClick={limpiar}
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Limpiar filtros
          </button>
        )}
      </div>

      {listados.length > 0 ? (
        <>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
            {listados.map((producto) => {
              const coop = pagina.cooperativas.get(producto.vendedor_id);
              if (!coop) return null;
              return (
                <ProductCard
                  key={producto.id}
                  producto={producto}
                  cooperativa={coop}
                  fotoUrl={pagina.fotosPorProducto.get(producto.id)?.thumb ?? null}
                />
              );
            })}
          </div>
          {hayMas && (
            <div ref={sentinelRef} className="mt-8 flex justify-center">
              <Button
                type="button"
                variant="outline"
                onClick={() => void cargarMas()}
                disabled={cargandoMas}
              >
                {cargandoMas ? "Cargando más…" : "Cargar más productos"}
              </Button>
            </div>
          )}
          {!hayMas && (
            <p className="mt-8 text-center text-xs text-muted-foreground">
              Has visto todo el catálogo con estos filtros.
            </p>
          )}
          {error && (
            <p className="mt-4 text-center text-xs text-destructive" role="alert">
              {error}
            </p>
          )}
        </>
      ) : cargando ? (
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-[4/5] animate-pulse rounded-[1.55rem] bg-muted" />
          ))}
        </div>
      ) : (
        <EmptyState
          className="mt-8"
          titulo={error ? "No se pudo cargar" : "Sin resultados"}
          mensaje={
            error
              ? "Revisa tu conexión e inténtalo de nuevo."
              : "Prueba con otra palabra o quita algún filtro."
          }
          accion={
            <Button type="button" variant="outline" onClick={limpiar}>
              Ver todo el catálogo
            </Button>
          }
        />
      )}

      <Sheet
        abierto={filtrosAbiertos}
        onCerrar={() => setFiltrosAbiertos(false)}
        titulo="Filtros"
        descripcion="Ajusta la búsqueda a lo que necesitas."
        lado="bottom"
        footer={
          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" onClick={limpiarBorrador} className="px-3">
              Limpiar
            </Button>
            <Button type="button" onClick={aplicarFiltros} className="flex-1">
              Ver productos
            </Button>
          </div>
        }
      >
        <div className="space-y-6">
          <GrupoFiltro
            titulo="Sector"
            activo={sectorBorrador}
            alCambiar={(v) => setSectorBorrador(v as "todos" | Sector)}
            opciones={SECTORES}
          />
          <GrupoFiltro
            titulo="Provincia"
            activo={provinciaBorrador}
            alCambiar={setProvinciaBorrador}
            opciones={[
              { valor: "todas", etiqueta: "Toda Cuba" },
              ...provincias.map((p) => ({ valor: p, etiqueta: p })),
            ]}
          />
          <GrupoFiltro
            titulo="Precio"
            activo={precioBorrador === null ? "sin-limite" : String(precioBorrador)}
            alCambiar={(v) =>
              setPrecioBorrador(v === "sin-limite" ? null : Number(v))
            }
            opciones={PRECIOS}
          />
          <GrupoFiltro
            titulo="Ordenar por"
            activo={ordenBorrador}
            alCambiar={(v) => setOrdenBorrador(v as Orden)}
            opciones={ORDENES}
          />
        </div>
      </Sheet>
    </div>
  );
}
