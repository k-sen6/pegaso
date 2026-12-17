"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CircleCheckBig,
  Edit3,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { EmptyState } from "@/components/empty-state";
import { supabase } from "@/lib/supabase";
import { useSesion } from "@/lib/auth";
import { ERROR_SESION_SIN_CONEXION } from "@/lib/sesion";
import { nuevoPendiente, procesarPendientes } from "@/lib/outbox";
import { guardarPendiente, listarPendientes } from "@/lib/db-local";
import { invalidarCatalogo } from "@/lib/catalogo";
import { rutaLocal } from "@/lib/base";
import { esDuplicado } from "@/lib/ids";
import { precioProducto } from "@/lib/precio";
import { SECTOR_LABELS } from "@/lib/perfil-opciones";
import { borrarFotosStorage, MAX_PRODUCTOS_POR_VENDEDOR } from "@/lib/subida";
import { formTieneDatos } from "@/lib/producto-form";
import {
  borrarBorrador,
  leerBorrador,
  type BorradorProducto,
} from "@/lib/borrador-producto";

interface ProductoRow {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  moneda: "CUP" | "USD";
  precio_cup: number;
  precio_usd: number | null;
  precio_anterior_cup: number | null;
  precio_anterior_usd: number | null;
  sector: string;
  destacado: boolean;
  vendedor_id: string;
  created_at: string;
}

interface CacheProductos {
  productos: ProductoRow[];
  fotos: [string, string][];
  ts: number;
}

function claveCacheProductos(userId: string): string {
  return `pegaso:productos:${userId}`;
}

function leerCacheProductos(userId: string): CacheProductos | null {
  try {
    const bruto = window.localStorage.getItem(claveCacheProductos(userId));
    if (!bruto) return null;
    const dato = JSON.parse(bruto) as Partial<CacheProductos>;
    if (!Array.isArray(dato.productos) || !Array.isArray(dato.fotos)) return null;
    return {
      productos: dato.productos as ProductoRow[],
      fotos: dato.fotos as [string, string][],
      ts: typeof dato.ts === "number" ? dato.ts : 0,
    };
  } catch {
    return null;
  }
}

function guardarCacheProductos(
  userId: string,
  productos: ProductoRow[],
  fotos: Map<string, string>
): void {
  try {
    const cache: CacheProductos = {
      productos,
      fotos: Array.from(fotos.entries()),
      ts: Date.now(),
    };
    window.localStorage.setItem(claveCacheProductos(userId), JSON.stringify(cache));
  } catch {
    // La caché es solo para pintar rápido; si no cabe, seguimos sin ella.
  }
}

function borrarCacheProductos(userId: string): void {
  try {
    window.localStorage.removeItem(claveCacheProductos(userId));
  } catch {
    // Nada que borrar.
  }
}

export default function PanelProductosVendedor({
  mostrarTitulo = true,
}: {
  mostrarTitulo?: boolean;
}) {
  const router = useRouter();
  const [productos, setProductos] = useState<ProductoRow[]>([]);
  const [fotos, setFotos] = useState<Map<string, string>>(new Map());
  const [cargando, setCargando] = useState(true);
  const [pendientes, setPendientes] = useState(0);
  const [aBorrar, setABorrar] = useState<ProductoRow | null>(null);
  const [borrando, setBorrando] = useState(false);
  const { session, cargando: cargandoSesion } = useSesion();
  const userId = session?.user?.id ?? null;
  const [sinSesion, setSinSesion] = useState(false);
  const [sinPlan, setSinPlan] = useState(false);
  const [borrador, setBorrador] = useState<BorradorProducto | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const borrandoRef = useRef(false);

  useEffect(() => {
    if (cargandoSesion) return;
    if (!userId) {
      setSinSesion(true);
      setSinPlan(false);
      setProductos([]);
      setFotos(new Map());
      setError(null);
      setCargando(false);
      return;
    }
    void cargar(userId);
  }, [cargandoSesion, userId]);

  useEffect(() => {
    if (!userId) {
      setBorrador(null);
      return;
    }
    let activo = true;
    void leerBorrador(userId)
      .then((guardado) => {
        if (!activo) return;
        setBorrador(
          guardado && formTieneDatos(guardado.form) ? guardado : null
        );
      })
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, [userId]);

  useEffect(() => {
    const idUsuario = userId;
    if (cargandoSesion || !idUsuario) return;
    let activo = true;

    async function reintentar() {
      if (!idUsuario) return;
      if (!navigator.onLine) {
        if (activo) setPendientes((await listarPendientes()).length);
        return;
      }
      const hechos = await procesarPendientes();
      const restantes = (await listarPendientes()).length;
      if (activo) setPendientes(restantes);
      if (hechos > 0) {
        await cargar(idUsuario);
        invalidarCatalogo();
      }
    }

    void reintentar();
    const alVolver = () => void reintentar();
    window.addEventListener("online", alVolver);
    return () => {
      activo = false;
      window.removeEventListener("online", alVolver);
    };
  }, [cargandoSesion, userId]);

  async function cargar(idUsuario: string) {
    const sb = supabase;
    if (!sb) {
      setSinSesion(false);
      setSinPlan(false);
      setCargando(false);
      setError("El backend no está disponible ahora mismo.");
      return;
    }

    setError(null);
    setSinSesion(false);
    setSinPlan(false);

    const cache = leerCacheProductos(idUsuario);
    if (cache) {
      setProductos(cache.productos);
      setFotos(new Map(cache.fotos));
      setCargando(false);
    } else {
      setCargando(true);
    }

    try {
      const { data: plan, error: errPlan } = await sb
        .from("suscripciones")
        .select("id")
        .eq("vendedor_id", idUsuario)
        .eq("estado", "activo")
        .gt("vence_en", new Date().toISOString())
        .limit(1)
        .maybeSingle();
      if (errPlan) throw errPlan;
      if (!plan) {
        setSinPlan(true);
        setProductos([]);
        setFotos(new Map());
        borrarCacheProductos(idUsuario);
        return;
      }

      const { data, error } = await sb
        .from("productos")
        .select("*")
        .eq("vendedor_id", idUsuario)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const lista = (data ?? []) as ProductoRow[];
      setProductos(lista);

      let mapa = cache ? new Map(cache.fotos) : new Map<string, string>();
      if (lista.length > 0) {
        const { data: fotosData, error: errFotos } = await sb
          .from("fotos")
          .select("producto_id, url, thumb_url, created_at")
          .eq("estado", "sincronizada")
          .in(
            "producto_id",
            lista.map((p) => p.id)
          )
          .order("created_at", { ascending: false });
        if (!errFotos) {
          mapa = new Map<string, string>();
          for (const f of fotosData ?? []) {
            if (f.producto_id && f.url && !mapa.has(f.producto_id)) {
              mapa.set(f.producto_id, f.thumb_url ?? f.url);
            }
          }
        }
      } else {
        mapa = new Map<string, string>();
      }
      setFotos(mapa);
      guardarCacheProductos(idUsuario, lista, mapa);
    } catch (e) {
      if (!cache) {
        setProductos([]);
        setFotos(new Map());
      }
      setError(
        e instanceof Error && e.message === ERROR_SESION_SIN_CONEXION
          ? "No se pudo comprobar tu sesión. Revisa la conexión e intenta de nuevo."
          : "No se pudieron cargar tus productos. Revisa la conexión e intenta de nuevo."
      );
    } finally {
      setCargando(false);
    }
  }

  function continuarBorrador() {
    router.push("/mi-cuenta/productos/nuevo");
  }

  function descartarBorrador() {
    if (userId) void borrarBorrador(userId);
    setBorrador(null);
    setAviso("Borrador descartado.");
  }

  function editar(p: ProductoRow) {
    router.push(`/mi-cuenta/productos/editar/?id=${encodeURIComponent(p.id)}`);
  }

  function pedirBorrar(p: ProductoRow) {
    setError(null);
    setABorrar(p);
  }

  async function eliminar(p: ProductoRow) {
    if (borrandoRef.current) return;
    const sb = supabase;
    if (!sb) return;
    borrandoRef.current = true;
    setBorrando(true);
    try {
      if (!navigator.onLine) {
        await guardarPendiente(
          nuevoPendiente(
            "producto-borrar",
            {
              nombre: p.nombre,
              descripcion: p.descripcion,
              precio_cup: p.precio_cup,
              sector: p.sector,
              destacado: p.destacado,
              vendedor_id: p.vendedor_id,
            },
            { productoId: p.id }
          )
        );
        setPendientes((await listarPendientes()).length);
        setAviso("Borrado guardado sin conexión. Se aplicará al volver la señal.");
        setABorrar(null);
        return;
      }
      const { data: fotosPrev } = await sb
        .from("fotos")
        .select("url, card_url, thumb_url")
        .eq("producto_id", p.id);
      const { error } = await sb.from("productos").delete().eq("id", p.id);
      if (error && !esDuplicado(error)) throw error;
      await sb.from("fotos").delete().eq("producto_id", p.id);
      await borrarFotosStorage(
        sb,
        (fotosPrev ?? []).flatMap((f) => [f.url, f.card_url, f.thumb_url])
      );
      setABorrar(null);
      if (userId) await cargar(userId);
      invalidarCatalogo();
    } catch {
      setError("No se pudo eliminar el producto. Intenta de nuevo.");
    } finally {
      borrandoRef.current = false;
      setBorrando(false);
    }
  }

  if (cargando) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl bg-card p-2 shadow-card">
            <div className="aspect-[4/3] w-full animate-pulse rounded-xl bg-surface-2" />
            <div className="space-y-2 px-2 pb-2 pt-3">
              <div className="h-4 w-3/4 animate-pulse rounded bg-surface-2" />
              <div className="h-5 w-1/3 animate-pulse rounded bg-surface-2" />
              <div className="h-3 w-full animate-pulse rounded bg-surface-2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (sinSesion) {
    return (
      <EmptyState
        titulo="Inicia sesión"
        mensaje="Entra a tu cuenta para gestionar tus productos."
        accion={
          <Button asChild>
            <Link href="/entrar">Iniciar sesión</Link>
          </Button>
        }
      />
    );
  }

  if (sinPlan) {
    return (
      <EmptyState
        titulo="Necesitas el Plan Vendedor"
        mensaje="Para publicar o editar productos necesitas un Plan Vendedor activo. Si ya pagaste, espera la aprobación."
        accion={
          <Button asChild>
            <Link href="/vender">Ver Plan Vendedor</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {mostrarTitulo && (
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.04em] sm:text-3xl">Mis productos</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Gestiona tu catálogo. Los cambios se reflejan al instante.
            </p>
          </div>
        )}
        <div className="flex flex-col items-start gap-2 sm:items-end">
          {!cargando && (
            <p className="text-xs text-muted-foreground tabular-nums">
              {productos.length}/{MAX_PRODUCTOS_POR_VENDEDOR} productos
            </p>
          )}
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link href="/mi-cuenta/productos/nuevo">
              <Plus className="size-4" aria-hidden="true" />
              Nuevo producto
            </Link>
          </Button>
        </div>
      </div>

      {borrador && (
        <div className="flex flex-col gap-3 rounded-3xl bg-primary/5 p-4 sm:flex-row sm:items-center">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
            <Sparkles className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">
              Tienes un borrador sin terminar
            </p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {borrador.form.nombre || "Producto sin nombre"} ·{" "}
              {borrador.revisando
                ? "Revisión final"
                : `Paso ${borrador.paso + 1} de 6`}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={descartarBorrador}>
              Descartar
            </Button>
            <Button size="sm" onClick={continuarBorrador}>
              Continuar
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}

      {pendientes > 0 && (
        <div className="rounded-2xl bg-warning/10 p-4 text-sm text-warning">
          {pendientes} producto{pendientes === 1 ? "" : "s"} esperando señal.
          Se publicará{pendientes === 1 ? "" : "n"} automáticamente.
        </div>
      )}

      {aviso && (
        <div className="flex items-start gap-2 rounded-2xl bg-success/10 p-4 text-sm text-success animate-fade-in">
          <CircleCheckBig
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{aviso}</span>
        </div>
      )}

      {error && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">
          <span className="min-w-0 flex-1">{error}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              if (userId) void cargar(userId);
            }}
          >
            Reintentar
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cargando ? (
          Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl bg-card p-2 shadow-card">
              <div className="aspect-[4/3] w-full animate-pulse rounded-xl bg-surface-2" />
              <div className="space-y-2 px-2 pb-2 pt-3">
                <div className="h-4 w-3/4 animate-pulse rounded bg-surface-2" />
                <div className="h-5 w-1/3 animate-pulse rounded bg-surface-2" />
                <div className="h-3 w-full animate-pulse rounded bg-surface-2" />
              </div>
            </div>
          ))
        ) : error && productos.length === 0 ? (
          <EmptyState
            className="col-span-full"
            titulo="No se pudieron cargar tus productos"
            mensaje="Revisa la conexión e intenta de nuevo."
            accion={
              <Button
                type="button"
                onClick={() => {
                  if (userId) void cargar(userId);
                }}
              >
                Reintentar
              </Button>
            }
          />
        ) : productos.length === 0 ? (
          <EmptyState
            className="col-span-full"
            titulo="Aún no tienes productos"
            mensaje="Publica tu primer producto con foto, precio y descripción para empezar a vender."
            accion={
              <Button asChild>
                <Link href="/mi-cuenta/productos/nuevo">Agregar primer producto</Link>
              </Button>
            }
          />
        ) : (
          productos.map((p) => (
            <article
              key={p.id}
              className="overflow-hidden rounded-2xl bg-card p-2 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-premium"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface-2">
                <img
                  src={fotos.get(p.id) ?? rutaLocal("/img/generica.avif")}
                  alt={p.nombre}
                  className="size-full object-cover"
                  loading="lazy"
                />
                {p.destacado && (
                  <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                    Destacado
                  </span>
                )}
              </div>
              <div className="px-2 pb-2 pt-3">
                <div className="mb-1 flex items-start justify-between gap-2">
                  <h3 className="truncate text-base font-semibold leading-snug">
                    {p.nombre}
                  </h3>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {new Date(p.created_at).toLocaleDateString("es-ES")}
                  </span>
                </div>
                <p className="mb-2 font-mono text-xl font-semibold tracking-[-0.02em]">
                  {precioProducto(p).texto}
                </p>
                <p className="mb-1 line-clamp-2 text-sm text-muted-foreground">
                  {p.descripcion}
                </p>
                <p className="mb-4 text-xs text-muted-foreground">
                  {SECTOR_LABELS[p.sector] ?? p.sector}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => editar(p)}
                    className="flex-1"
                  >
                    <Edit3 className="mr-1 size-4" aria-hidden="true" />
                    Editar
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => pedirBorrar(p)}
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Eliminar ${p.nombre}`}
                    title="Eliminar"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>

      <Sheet
        abierto={Boolean(aBorrar)}
        onCerrar={() => {
          if (!borrando) setABorrar(null);
        }}
        titulo="Eliminar producto"
        descripcion="Esta acción no se puede deshacer."
        lado="bottom"
        footer={
          <div className="grid grid-cols-2 gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setABorrar(null)}
              disabled={borrando}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => aBorrar && eliminar(aBorrar)}
              disabled={borrando}
            >
              {borrando ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Borrando…
                </>
              ) : (
                <>
                  <Trash2 className="size-4" aria-hidden="true" />
                  Eliminar
                </>
              )}
            </Button>
          </div>
        }
      >
        {aBorrar && (
          <div className="py-2 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <Trash2 className="size-6" aria-hidden="true" />
            </div>
            <p className="mt-4 text-base font-medium">¿Eliminar «{aBorrar.nombre}»?</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Se borrará el producto y su foto. Si estás sin conexión, el cambio
              se aplicará cuando vuelva la señal.
            </p>
            {error && (
              <p className="mt-4 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
        )}
      </Sheet>
    </div>
  );
}
