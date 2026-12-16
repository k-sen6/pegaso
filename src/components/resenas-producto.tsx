"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSesion } from "@/lib/auth";
import {
  guardarResena,
  listarResenas,
  resumenResenas,
  type Resena,
} from "@/lib/resenas";

function Estrellas({
  valor,
  tamano = "md",
}: {
  valor: number;
  tamano?: "sm" | "md" | "lg";
}) {
  const clase =
    tamano === "lg" ? "size-6" : tamano === "sm" ? "size-3.5" : "size-5";
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${clase} ${
            n <= Math.round(valor)
              ? "fill-current text-warning"
              : "text-muted-foreground/35"
          }`}
        />
      ))}
    </span>
  );
}

export function ResenasProducto({
  productoId,
  vendedorId,
  valoracionInicial,
  countInicial,
}: {
  productoId: string;
  vendedorId: string | null;
  valoracionInicial?: number | null;
  countInicial?: number;
}) {
  const { session, cargando: cargandoSesion } = useSesion();
  const [resenas, setResenas] = useState<Resena[]>([]);
  const [promedio, setPromedio] = useState<number | null>(
    valoracionInicial ?? null
  );
  const [count, setCount] = useState(countInicial ?? 0);
  const [cargando, setCargando] = useState(true);
  const [seleccion, setSeleccion] = useState<number>(0);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  const userId = session?.user.id ?? null;
  const esPropio = Boolean(userId && vendedorId && userId === vendedorId);

  useEffect(() => {
    let activo = true;
    setCargando(true);
    setError(null);
    listarResenas(productoId)
      .then((lista) => {
        if (!activo) return;
        setResenas(lista);
        const resumen = resumenResenas(lista);
        setPromedio(resumen.promedio);
        setCount(resumen.count);
        const mia = userId
          ? lista.find((r) => r.usuario_id === userId)
          : undefined;
        setSeleccion(mia ? Number(mia.calificacion) : 0);
      })
      .catch(() => {
        if (!activo) return;
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [productoId, userId]);

  async function guardar() {
    if (!userId) {
      setError("Inicia sesión para valorar.");
      return;
    }
    if (seleccion < 1 || seleccion > 5) {
      setError("Elige de 1 a 5 estrellas.");
      return;
    }
    setGuardando(true);
    setError(null);
    setMensaje(null);
    try {
      await guardarResena(productoId, userId, seleccion);
      const lista = await listarResenas(productoId);
      setResenas(lista);
      const resumen = resumenResenas(lista);
      setPromedio(resumen.promedio);
      setCount(resumen.count);
      setMensaje("Tu valoración se guardó.");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "No se pudo guardar tu valoración."
      );
    } finally {
      setGuardando(false);
    }
  }

  const mia = userId
    ? resenas.find((r) => r.usuario_id === userId)
    : undefined;

  return (
    <section
      className="mt-10 rounded-3xl bg-surface-2 p-5 sm:p-6"
      aria-labelledby="valoraciones"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="valoraciones" className="text-lg font-semibold tracking-tight">
            Valoraciones
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Solo estrellas, sin comentarios. Solo pueden valorar usuarios con
            cuenta.
          </p>
        </div>
        {!cargando && count > 0 && promedio != null && (
          <div className="text-right">
            <p className="font-mono text-2xl font-semibold">
              {promedio.toFixed(1)}
            </p>
            <Estrellas valor={promedio} tamano="sm" />
            <p className="mt-1 text-xs text-muted-foreground">
              {count} valoración{count === 1 ? "" : "es"}
            </p>
          </div>
        )}
      </div>

      {cargando ? (
        <div className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Cargando valoraciones…
        </div>
      ) : (
        <>
          {count === 0 ? (
            <p className="mt-5 text-sm text-muted-foreground">
              Todavía no hay valoraciones. Sé el primero en puntuar este
              producto.
            </p>
          ) : (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Estrellas valor={promedio ?? 0} tamano="lg" />
              <p className="text-sm text-muted-foreground">
                {promedio?.toFixed(1)} de 5 · {count} valoración
                {count === 1 ? "" : "es"}
              </p>
            </div>
          )}

          <div className="mt-5 border-t border-border-subtle pt-5">
            {cargandoSesion ? null : !userId ? (
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <p className="text-muted-foreground">
                  Inicia sesión para valorar este producto.
                </p>
                <Button asChild size="sm">
                  <Link href="/entrar">Iniciar sesión</Link>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <Link href="/registro">Crear cuenta</Link>
                </Button>
              </div>
            ) : esPropio ? (
              <p className="text-sm text-muted-foreground">
                No puedes valorar tu propio producto.
              </p>
            ) : (
              <div>
                <p className="text-sm font-medium">
                  {mia ? "Tu valoración" : "¿Cuántas estrellas le das?"}
                </p>
                <div
                  className="mt-2 flex items-center gap-1"
                  role="group"
                  aria-label="Elige una calificación de 1 a 5 estrellas"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        setSeleccion(n);
                        setMensaje(null);
                        setError(null);
                      }}
                      aria-label={`${n} estrella${n === 1 ? "" : "s"}`}
                      aria-pressed={seleccion === n}
                      disabled={guardando}
                      className="rounded-md p-1 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Star
                        className={`size-8 ${
                          n <= seleccion
                            ? "fill-current text-warning"
                            : "text-muted-foreground/40"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    onClick={() => void guardar()}
                    disabled={guardando || seleccion < 1}
                  >
                    {guardando && (
                      <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
                    )}
                    {mia ? "Actualizar valoración" : "Guardar valoración"}
                  </Button>
                  {seleccion > 0 && !mia && (
                    <span className="text-sm text-muted-foreground">
                      {seleccion} de 5 estrellas
                    </span>
                  )}
                </div>
                {error && (
                  <p className="mt-3 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
                    {error}
                  </p>
                )}
                {mensaje && (
                  <p className="mt-3 rounded-xl bg-success/10 px-4 py-3 text-sm text-success" role="status">
                    {mensaje}
                  </p>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
