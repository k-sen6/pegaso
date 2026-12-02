"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/product-card";
import { EmptyState } from "@/components/empty-state";
import { useCatalogoVivo, type Sector } from "@/lib/catalogo";
import { cn } from "cn";

type Orden = "relevancia" | "precio-asc" | "precio-desc" | "nombre";

const PRECIOS: { etiqueta: string; max: number | null }[] = [
  { etiqueta: "Sin límite", max: null },
  { etiqueta: "Hasta 1 000 CUP", max: 1_000 },
  { etiqueta: "Hasta 3 000 CUP", max: 3_000 },
  { etiqueta: "Hasta 6 000 CUP", max: 6_000 },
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
    <div>
      <p className="mb-2 text-xs font-medium text-muted-foreground">{titulo}</p>
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        {opciones.map((op) => (
          <button
            key={op.valor}
            type="button"
            onClick={() => alCambiar(op.valor)}
            aria-pressed={activo === op.valor}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
              activo === op.valor
                ? "border-primary bg-primary font-medium text-primary-foreground"
                : "border-border/70 bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
            )}
          >
            {op.etiqueta}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Catalogo() {
  const {
    productos: PRODUCTOS,
    cooperativas,
    fotosPorProducto,
  } = useCatalogoVivo();
  const [texto, setTexto] = useState("");
  const [sector, setSector] = useState<"todos" | Sector>("todos");
  const [provincia, setProvincia] = useState("todas");
  const [precioMax, setPrecioMax] = useState<null | number>(null);
  const [orden, setOrden] = useState<Orden>("relevancia");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get("sector");
    if (s) setSector(s);
    const p = params.get("provincia");
    if (p) setProvincia(p);
  }, []);

  const provincias = useMemo(
    () =>
      Array.from(
        new Set(
          PRODUCTOS.map((p) => cooperativas.get(p.vendedor_id)?.provincia).filter(Boolean)
        )
      ).sort() as string[],
    [PRODUCTOS, cooperativas]
  );

  const listados = useMemo(() => {
    const t = texto.trim().toLowerCase();
    const filtrados = PRODUCTOS.filter((producto) => {
      const coop = cooperativas.get(producto.vendedor_id);
      if (!coop || coop.verificacion === "rechazado") return false;
      if (sector !== "todos" && producto.sector !== sector) return false;
      if (provincia !== "todas" && coop.provincia !== provincia) return false;
      if (precioMax !== null && producto.precio_cup > precioMax) return false;
      if (t && !`${producto.nombre} ${producto.descripcion}`.toLowerCase().includes(t))
        return false;
      return true;
    });
    return [...filtrados].sort((a, b) => {
      switch (orden) {
        case "precio-asc":
          return a.precio_cup - b.precio_cup;
        case "precio-desc":
          return b.precio_cup - a.precio_cup;
        case "nombre":
          return a.nombre.localeCompare(b.nombre, "es");
        default:
          return Number(b.destacado) - Number(a.destacado);
      }
    });
  }, [texto, sector, provincia, precioMax, orden, PRODUCTOS, cooperativas]);

  const hayFiltros =
    texto ||
    sector !== "todos" ||
    provincia !== "todas" ||
    precioMax !== null ||
    orden !== "relevancia";

  function limpiar() {
    setTexto("");
    setSector("todos");
    setProvincia("todas");
    setPrecioMax(null);
    setOrden("relevancia");
  }

  return (
    <div>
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
          className="h-12 border-border/70 bg-card pl-12 pr-12 shadow-card"
        />
        {texto && (
          <button
            type="button"
            onClick={() => setTexto("")}
            aria-label="Limpiar búsqueda"
            className="absolute right-2 top-1/2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="mt-6 grid gap-6 rounded-2xl border border-border/70 bg-card p-5 shadow-card lg:grid-cols-12 lg:gap-8">
        <div className="grid gap-5 sm:grid-cols-2 lg:col-span-8">
          <GrupoFiltro
            titulo="Sector"
            activo={sector}
            alCambiar={setSector}
            opciones={SECTORES}
          />
          <GrupoFiltro
            titulo="Provincia"
            activo={provincia}
            alCambiar={setProvincia}
            opciones={[
              { valor: "todas", etiqueta: "Toda Cuba" },
              ...provincias.map((p) => ({ valor: p, etiqueta: p })),
            ]}
          />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:col-span-4">
          <label className="grid gap-2 text-xs font-medium text-muted-foreground">
            Precio
            <Select
              value={precioMax === null ? "sin-limite" : String(precioMax)}
              onChange={(e) => setPrecioMax(e.target.value === "sin-limite" ? null : Number(e.target.value))}
              aria-label="Filtrar por precio"
              className="text-sm text-foreground"
            >
              {PRECIOS.map((p) => (
                <option key={p.etiqueta} value={p.max === null ? "sin-limite" : String(p.max)}>
                  {p.etiqueta}
                </option>
              ))}
            </Select>
          </label>
          <label className="grid gap-2 text-xs font-medium text-muted-foreground">
            Orden
            <Select
              value={orden}
              onChange={(e) => setOrden(e.target.value as Orden)}
              aria-label="Ordenar resultados"
              className="text-sm text-foreground"
            >
              <option value="relevancia">Relevancia</option>
              <option value="precio-asc">Menor precio</option>
              <option value="precio-desc">Mayor precio</option>
              <option value="nombre">Nombre A–Z</option>
            </Select>
          </label>
        </div>
      </div>

      <div className="mt-6 flex items-baseline justify-between gap-3">
        <p className="text-sm text-muted-foreground" role="status">
          {listados.length} {listados.length === 1 ? "producto" : "productos"}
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
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
          {listados.map((producto) => {
            const coop = cooperativas.get(producto.vendedor_id)!;
            return (
              <ProductCard
                key={producto.id}
                producto={producto}
                cooperativa={coop}
                fotoUrl={fotosPorProducto.get(producto.id)?.thumb ?? null}
              />
            );
          })}
        </div>
      ) : (
        <EmptyState
          className="mt-8"
          titulo="Sin resultados"
          mensaje="Prueba con otra palabra o quita algún filtro."
          accion={
            <Button type="button" variant="outline" onClick={limpiar}>
              Ver todo el catálogo
            </Button>
          }
        />
      )}
    </div>
  );
}
