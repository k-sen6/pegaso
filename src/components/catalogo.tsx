"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpDown, Search, SlidersHorizontal, X } from "lucide-react";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { ProductCard } from "@/components/product-card";
import { EmptyState } from "@/components/empty-state";
import {
  useMunicipios,
  usePaginaCatalogo,
  useProvincias,
  type OrdenCatalogo,
  type Sector,
} from "@/lib/catalogo";
import { formatearPrecio, type MonedaProducto } from "@/lib/precio";
import { SECTORES as SECTORES_CATALOGO } from "@/lib/perfil-opciones";
import { cn } from "cn";

type Orden = OrdenCatalogo;

const MONEDAS_FILTRO: { valor: string; etiqueta: string }[] = [
  { valor: "todas", etiqueta: "Todas" },
  { valor: "CUP", etiqueta: "CUP" },
  { valor: "USD", etiqueta: "USD" },
];

const ORDENES: { valor: Orden; etiqueta: string }[] = [
  { valor: "relevancia", etiqueta: "Relevancia" },
  { valor: "precio-asc", etiqueta: "Menor precio" },
  { valor: "precio-desc", etiqueta: "Mayor precio" },
  { valor: "nombre", etiqueta: "Nombre A–Z" },
];

const SECTORES: { valor: string; etiqueta: string }[] = [
  { valor: "todos", etiqueta: "Todos" },
  ...SECTORES_CATALOGO.map((sector) => ({
    valor: sector.valor,
    etiqueta: sector.etiqueta,
  })),
];

function GrupoFiltro({
  titulo,
  opciones,
  activo,
  alCambiar,
  nota,
  compacto = false,
}: {
  titulo: string;
  opciones: { valor: string; etiqueta: string }[];
  activo: string;
  alCambiar: (v: string) => void;
  nota?: string;
  compacto?: boolean;
}) {
  return (
    <section>
      <h3 className="text-sm font-semibold tracking-[-0.01em]">{titulo}</h3>
      {nota && (
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{nota}</p>
      )}
      <div className="mt-2.5 flex flex-wrap gap-2">
        {opciones.map((op) => (
          <button
            key={op.valor}
            type="button"
            onClick={() => alCambiar(op.valor)}
            aria-pressed={activo === op.valor}
            className={cn(
              "rounded-full transition-colors",
              compacto
                ? "min-h-9 px-3 py-1.5 text-[13px]"
                : "min-h-10 px-3.5 py-2 text-sm",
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

function textoRangoPrecio(
  min: number | null,
  max: number | null,
  moneda: MonedaProducto | ""
): string | null {
  if (!moneda || (min == null && max == null)) return null;
  if (min != null && max != null) {
    return `${formatearPrecio(moneda, min)} – ${formatearPrecio(moneda, max)}`;
  }
  if (min != null) return `Desde ${formatearPrecio(moneda, min)}`;
  return `Hasta ${formatearPrecio(moneda, max!)}`;
}

export function Catalogo() {
  const [texto, setTexto] = useState("");
  const [sector, setSector] = useState<"todos" | Sector>("todos");
  const [provincia, setProvincia] = useState("todas");
  const [municipio, setMunicipio] = useState("");
  const [moneda, setMoneda] = useState<MonedaProducto | "">("");
  const [precioMin, setPrecioMin] = useState<null | number>(null);
  const [precioMax, setPrecioMax] = useState<null | number>(null);
  const [orden, setOrden] = useState<Orden>("relevancia");
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false);
  const [sectorBorrador, setSectorBorrador] = useState<"todos" | Sector>("todos");
  const [provinciaBorrador, setProvinciaBorrador] = useState("todas");
  const [municipioBorrador, setMunicipioBorrador] = useState("");
  const [monedaBorrador, setMonedaBorrador] = useState<MonedaProducto | "">("");
  const [precioMinBorrador, setPrecioMinBorrador] = useState<null | number>(null);
  const [precioMaxBorrador, setPrecioMaxBorrador] = useState<null | number>(null);
  const [ordenBorrador, setOrdenBorrador] = useState<Orden>("relevancia");
  const [textoDebounced, setTextoDebounced] = useState("");
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const { pagina, cargando, cargandoMas, error, hayMas, cargarMas } =
    usePaginaCatalogo({
      q: textoDebounced,
      sector,
      provincia,
      municipio,
      moneda,
      precioMin,
      precioMax,
      orden,
    });
  const { provincias } = useProvincias();
  const { municipios, cargando: cargandoMunicipios } = useMunicipios(provinciaBorrador);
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
    if (!moneda && (orden === "precio-asc" || orden === "precio-desc")) {
      setOrden("relevancia");
    }
  }, [moneda, orden]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get("sector");
    if (s) setSector(s);
    const p = params.get("provincia");
    if (p) {
      setProvincia(p);
      const m = params.get("municipio");
      if (m) setMunicipio(m);
    }
  }, []);

  const filtrosActivos =
    Number(sector !== "todos") +
    Number(provincia !== "todas") +
    Number(municipio !== "") +
    Number(Boolean(moneda)) +
    Number(precioMin !== null || precioMax !== null);
  const hayFiltros =
    Boolean(texto) ||
    filtrosActivos > 0 ||
    orden !== "relevancia";

  const etiquetaSector = SECTORES.find((s) => s.valor === sector)?.etiqueta ?? sector;
  const etiquetaOrden = ORDENES.find((o) => o.valor === orden)?.etiqueta;
  const etiquetaPrecio = textoRangoPrecio(precioMin, precioMax, moneda);

  function limpiar() {
    setTexto("");
    setSector("todos");
    setProvincia("todas");
    setMunicipio("");
    setMoneda("");
    setPrecioMin(null);
    setPrecioMax(null);
    setOrden("relevancia");
  }

  function abrirFiltros() {
    setSectorBorrador(sector);
    setProvinciaBorrador(provincia);
    setMunicipioBorrador(municipio);
    setMonedaBorrador(moneda);
    setPrecioMinBorrador(precioMin);
    setPrecioMaxBorrador(precioMax);
    setOrdenBorrador(orden);
    setFiltrosAbiertos(true);
  }

  function limpiarBorrador() {
    setSectorBorrador("todos");
    setProvinciaBorrador("todas");
    setMunicipioBorrador("");
    setMonedaBorrador("");
    setPrecioMinBorrador(null);
    setPrecioMaxBorrador(null);
    setOrdenBorrador("relevancia");
  }

  function aplicarFiltros() {
    let min = precioMinBorrador;
    let max = precioMaxBorrador;
    if (min != null && max != null && min > max) {
      [min, max] = [max, min];
    }
    const ordenFinal =
      !monedaBorrador &&
      (ordenBorrador === "precio-asc" || ordenBorrador === "precio-desc")
        ? "relevancia"
        : ordenBorrador;
    setSector(sectorBorrador);
    setProvincia(provinciaBorrador);
    setMunicipio(provinciaBorrador === "todas" ? "" : municipioBorrador);
    setMoneda(monedaBorrador);
    setPrecioMin(monedaBorrador ? min : null);
    setPrecioMax(monedaBorrador ? max : null);
    setOrden(ordenFinal);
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
              <option
                key={o.valor}
                value={o.valor}
                disabled={
                  !moneda &&
                  (o.valor === "precio-asc" || o.valor === "precio-desc")
                }
              >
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
              <ChipActivo
                etiqueta={provincia}
                onQuitar={() => {
                  setProvincia("todas");
                  setMunicipio("");
                }}
              />
            )}
            {municipio && (
              <ChipActivo etiqueta={municipio} onQuitar={() => setMunicipio("")} />
            )}
            {moneda && (
              <ChipActivo
                etiqueta={`Moneda: ${moneda}`}
                onQuitar={() => {
                  setMoneda("");
                  setPrecioMin(null);
                  setPrecioMax(null);
                  if (orden === "precio-asc" || orden === "precio-desc") {
                    setOrden("relevancia");
                  }
                }}
              />
            )}
            {etiquetaPrecio && (
              <ChipActivo
                etiqueta={etiquetaPrecio}
                onQuitar={() => {
                  setPrecioMin(null);
                  setPrecioMax(null);
                }}
              />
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
            alCambiar={(v) => {
              setProvinciaBorrador(v);
              setMunicipioBorrador("");
            }}
            opciones={[
              { valor: "todas", etiqueta: "Toda Cuba" },
              ...provincias.map((p) => ({ valor: p, etiqueta: p })),
            ]}
          />
          {provinciaBorrador !== "todas" &&
            (provinciaBorrador === "La Habana" ||
              cargandoMunicipios ||
              municipios.length > 0) && (
              <GrupoFiltro
                titulo="Municipio"
                nota={
                  cargandoMunicipios && municipios.length === 0
                    ? "Cargando municipios…"
                    : provinciaBorrador === "La Habana"
                      ? "Elige entre los 15 municipios de La Habana."
                      : "Municipios con vendedores en esta provincia."
                }
                activo={municipioBorrador}
                alCambiar={setMunicipioBorrador}
                compacto
                opciones={[
                  { valor: "", etiqueta: "Todos" },
                  ...municipios.map((m) => ({ valor: m, etiqueta: m })),
                ]}
              />
            )}
          <GrupoFiltro
            titulo="Moneda"
            activo={monedaBorrador || "todas"}
            alCambiar={(v) => {
              const valor = v === "CUP" || v === "USD" ? v : "";
              setMonedaBorrador(valor);
              if (!valor) {
                setPrecioMinBorrador(null);
                setPrecioMaxBorrador(null);
                if (
                  ordenBorrador === "precio-asc" ||
                  ordenBorrador === "precio-desc"
                ) {
                  setOrdenBorrador("relevancia");
                }
              }
            }}
            opciones={MONEDAS_FILTRO}
          />
          <section>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold tracking-[-0.01em]">
                Precio personalizado
              </h3>
              <button
                type="button"
                onClick={() => {
                  setPrecioMinBorrador(null);
                  setPrecioMaxBorrador(null);
                }}
                className="text-xs font-medium text-primary underline-offset-4 hover:underline"
              >
                Cualquier precio
              </button>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {monedaBorrador
                ? "Escribe un mínimo, un máximo o ambos."
                : "Elige CUP o USD para filtrar por precio."}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className="grid gap-1 text-xs text-muted-foreground">
                <span>Desde</span>
                <Input
                  type="number"
                  min="0"
                  step={monedaBorrador === "USD" ? "0.01" : "1"}
                  inputMode={monedaBorrador === "USD" ? "decimal" : "numeric"}
                  disabled={!monedaBorrador}
                  value={precioMinBorrador ?? ""}
                  onChange={(e) =>
                    setPrecioMinBorrador(
                      e.target.value === "" ? null : Number(e.target.value)
                    )
                  }
                  placeholder="Mínimo"
                  className="h-11 rounded-xl border-border-subtle bg-card"
                />
              </label>
              <label className="grid gap-1 text-xs text-muted-foreground">
                <span>Hasta</span>
                <Input
                  type="number"
                  min="0"
                  step={monedaBorrador === "USD" ? "0.01" : "1"}
                  inputMode={monedaBorrador === "USD" ? "decimal" : "numeric"}
                  disabled={!monedaBorrador}
                  value={precioMaxBorrador ?? ""}
                  onChange={(e) =>
                    setPrecioMaxBorrador(
                      e.target.value === "" ? null : Number(e.target.value)
                    )
                  }
                  placeholder="Máximo"
                  className="h-11 rounded-xl border-border-subtle bg-card"
                />
              </label>
            </div>
          </section>
          <GrupoFiltro
            titulo="Ordenar por"
            activo={ordenBorrador}
            alCambiar={(v) => setOrdenBorrador(v as Orden)}
            opciones={ORDENES.filter(
              (o) =>
                monedaBorrador ||
                (o.valor !== "precio-asc" && o.valor !== "precio-desc")
            )}
          />
        </div>
      </Sheet>
    </div>
  );
}
