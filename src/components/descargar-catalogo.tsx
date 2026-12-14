"use client";

import { useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  descargarCatalogoCompleto,
  estadoCatalogoDescargado,
} from "@/lib/catalogo";

type Estado = { productos: number; vendedores: number; ts: number } | null;

export function DescargarCatalogo() {
  const [estado, setEstado] = useState<Estado>(null);
  const [cargando, setCargando] = useState(false);
  const [progreso, setProgreso] = useState<{ hechos: number; total: number } | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    estadoCatalogoDescargado().then((res) => {
      if (activo) setEstado(res);
    });
    return () => {
      activo = false;
    };
  }, []);

  async function descargar() {
    setCargando(true);
    setError(null);
    setProgreso(null);
    try {
      const snap = await descargarCatalogoCompleto((hechos, total) =>
        setProgreso({ hechos, total })
      );
      setEstado({
        productos: snap.productos.length,
        vendedores: snap.vendedores.length,
        ts: snap.ts,
      });
    } catch {
      setError("No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setCargando(false);
      setProgreso(null);
    }
  }

  return (
    <section className="rounded-2xl border border-border-subtle bg-card p-5 shadow-card">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Download className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold tracking-tight">Catálogo sin conexión</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {estado
              ? `Guardado en este dispositivo: ${estado.productos} productos de ${estado.vendedores} vendedores.`
              : "Guarda los productos y vendedores en este dispositivo para consultarlos cuando no haya señal."}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Las fotos se guardan a medida que las ves. Puedes actualizar el
            catálogo guardado cuando tengas conexión.
          </p>
          {estado && (
            <p className="mt-1 text-xs text-muted-foreground">
              Actualizado el{" "}
              {new Date(estado.ts).toLocaleDateString("es-CU", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
              .
            </p>
          )}
          {progreso && progreso.total > 0 && (
            <p className="mt-2 text-xs text-muted-foreground" role="status">
              Descargando {Math.min(progreso.hechos, progreso.total)} de{" "}
              {progreso.total}…
            </p>
          )}
          {error && (
            <p className="mt-2 text-xs text-destructive" role="alert">
              {error}
            </p>
          )}
          <Button
            type="button"
            className="mt-3"
            variant={estado ? "outline" : "default"}
            onClick={() => void descargar()}
            disabled={cargando}
          >
            {estado ? (
              <RefreshCw className="size-4" aria-hidden="true" />
            ) : (
              <Download className="size-4" aria-hidden="true" />
            )}
            {cargando
              ? "Guardando…"
              : estado
                ? "Actualizar catálogo guardado"
                : "Guardar catálogo"}
          </Button>
        </div>
      </div>
    </section>
  );
}
