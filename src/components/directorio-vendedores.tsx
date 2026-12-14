"use client";

import { useEffect, useState, useMemo } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { CoopCard } from "@/components/coop-card";
import { EmptyState } from "@/components/empty-state";
import { supabase } from "@/lib/supabase";
import type { Cooperativa, Sector } from "@/lib/catalogo";
import { cn } from "cn";

type Filtro = "todos" | Sector;

export function DirectorioVendedores() {
  const [vendedores, setVendedores] = useState<Cooperativa[]>([]);
  const [cargando, setCargando] = useState(true);
  const [texto, setTexto] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");

  useEffect(() => {
    if (!supabase) {
      setCargando(false);
      return;
    }
    let montado = true;
    (async () => {
      try {
        const { data, error } = await supabase
          .from("catalogo_vendedores")
          .select("*")
          .order("nombre")
          .limit(500);
        if (error) throw error;
        if (montado) {
          const filas = (data ?? []) as unknown as (Cooperativa & {
            productos_count?: number;
          })[];
          setVendedores(
            filas.map((fila) => ({
              ...fila,
              productosCount: Number(fila.productos_count ?? 0),
            }))
          );
        }
      } catch {
        // sin red
      } finally {
        if (montado) setCargando(false);
      }
    })();
    return () => {
      montado = false;
    };
  }, []);

  const listados = useMemo(() => {
    const t = texto.trim().toLowerCase();
    return vendedores.filter((coop) => {
      if (filtro !== "todos" && coop.sector !== filtro) return false;
      if (t && !`${coop.nombre} ${coop.provincia} ${coop.municipio} ${coop.descripcion}`.toLowerCase().includes(t)) return false;
      return true;
    });
  }, [texto, filtro, vendedores]);

  if (cargando) {
    return (
      <div className="grid gap-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-4 rounded-2xl bg-card p-4 shadow-card">
            <div className="size-12 animate-pulse rounded-full bg-muted" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-40 animate-pulse rounded bg-muted" />
              <div className="h-3 w-56 animate-pulse rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-5 grid gap-3 sm:flex sm:items-center">
        <div className="relative sm:max-w-sm sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Busca vendedor, municipio o provincia…"
            aria-label="Buscar vendedores"
            className="h-12 rounded-full border-border-subtle bg-card pl-10 pr-10 shadow-card"
          />
          {texto && (
            <button
              type="button"
              onClick={() => setTexto("")}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-surface-2 hover:text-foreground"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {["todos", "agroalimentario", "textil", "artesania", "servicios", "tic"].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFiltro(s)}
              aria-pressed={filtro === s}
              className={cn(
                "min-h-10 rounded-full px-3.5 py-2 text-sm transition-colors",
                filtro === s
                  ? "bg-primary font-medium text-primary-foreground shadow-card"
                  : "bg-surface-2 text-muted-foreground hover:bg-surface-3 hover:text-foreground",
              )}
            >
              {s === "todos"
                ? "Todos"
                : s === "agroalimentario"
                ? "Agroalimentario"
                : s === "textil"
                ? "Textil"
                : s === "artesania"
                ? "Artesanía"
                : s === "servicios"
                ? "Servicios"
                : "TIC"}
            </button>
          ))}
        </div>
      </div>

      <p className="mb-4 text-sm text-muted-foreground" role="status">
        {listados.length} vendedor{listados.length === 1 ? "" : "es"}
      </p>

      {listados.length > 0 ? (
        <div className="grid gap-2">
          {listados.map((cooperativa) => (
            <CoopCard key={cooperativa.id} cooperativa={cooperativa} />
          ))}
        </div>
      ) : (
        <EmptyState
          titulo="Sin resultados"
          mensaje="Prueba con otra palabra o cambia el sector."
        />
      )}
    </div>
  );
}
