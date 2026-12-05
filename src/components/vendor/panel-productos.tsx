"use client";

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
import { supabase } from "@/lib/supabase";
import { asegurarPerfilVendedor } from "@/lib/auth";
import { nuevoPendiente, procesarPendientes } from "@/lib/outbox";
import { guardarPendiente, listarPendientes } from "@/lib/db-local";
import { sincronizarCatalogo } from "@/lib/catalogo";
import { rutaLocal } from "@/lib/base";
import { esDuplicado } from "@/lib/ids";
import { formatoPrecioCup } from "@/lib/precio";
import { SECTOR_LABELS } from "@/lib/perfil-opciones";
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
  precio_cup: number;
  sector: string;
  destacado: boolean;
  vendedor_id: string;
  created_at: string;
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
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [borrador, setBorrador] = useState<BorradorProducto | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const borrandoRef = useRef(false);

  useEffect(() => {
    cargar();
  }, []);

  useEffect(() => {
    if (!usuarioId) {
      setBorrador(null);
      return;
    }
    let activo = true;
    void leerBorrador(usuarioId)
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
  }, [usuarioId]);

  useEffect(() => {
    let activo = true;

    async function reintentar() {
      if (!navigator.onLine) {
        if (activo) setPendientes((await listarPendientes()).length);
        return;
      }
      const hechos = await procesarPendientes();
      const restantes = (await listarPendientes()).length;
      if (activo) setPendientes(restantes);
      if (hechos > 0) {
        await cargar();
        void sincronizarCatalogo(true);
      }
    }

    void reintentar();
    const alVolver = () => void reintentar();
    window.addEventListener("online", alVolver);
    return () => {
      activo = false;
      window.removeEventListener("online", alVolver);
    };
  }, []);

  useEffect(() => {
    if (!aBorrar) return;
    const alEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !borrandoRef.current) setABorrar(null);
    };
    window.addEventListener("keydown", alEscape);
    return () => window.removeEventListener("keydown", alEscape);
  }, [aBorrar]);

  async function cargar() {
    const sb = supabase;
    if (!sb) {
      setUsuarioId(null);
      setCargando(false);
      return;
    }
    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user) {
      setUsuarioId(null);
      setProductos([]);
      setCargando(false);
      return;
    }
    setUsuarioId(user.id);
    setCargando(true);
    try {
      const vendedorId = await asegurarPerfilVendedor(user, null);
      const { data, error } = await sb
        .from("productos")
        .select("*")
        .eq("vendedor_id", vendedorId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const lista = data ?? [];
      setProductos(lista);

      if (lista.length > 0) {
        const { data: fotosData } = await sb
          .from("fotos")
          .select("producto_id, url, thumb_url, created_at")
          .eq("estado", "sincronizada")
          .in(
            "producto_id",
            lista.map((p) => p.id)
          )
          .order("created_at", { ascending: false });
        const mapa = new Map<string, string>();
        for (const f of fotosData ?? []) {
          if (f.producto_id && f.url && !mapa.has(f.producto_id)) {
            mapa.set(f.producto_id, f.thumb_url ?? f.url);
          }
        }
        setFotos(mapa);
      } else {
        setFotos(new Map());
      }
    } catch {
      // sin red
    } finally {
      setCargando(false);
    }
  }

  function continuarBorrador() {
    router.push("/mi-cuenta/productos/nuevo");
  }

  function descartarBorrador() {
    if (usuarioId) void borrarBorrador(usuarioId);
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
      const { error } = await sb.from("productos").delete().eq("id", p.id);
      if (error && !esDuplicado(error)) throw error;
      setABorrar(null);
      await cargar();
      void sincronizarCatalogo(true);
    } catch {
      setError("No se pudo eliminar el producto. Intenta de nuevo.");
    } finally {
      borrandoRef.current = false;
      setBorrando(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {mostrarTitulo && (
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Mis productos</h1>
            <p className="text-muted-foreground">
              Gestiona tu catálogo. Los cambios se reflejan al instante.
            </p>
          </div>
        )}
        <Button asChild className="btn-premium h-[48px] px-6">
          <Link href="/mi-cuenta/productos/nuevo">
            <Plus className="mr-2 size-5" aria-hidden="true" />
            Nuevo producto
          </Link>
        </Button>
      </div>

      {borrador && (
        <div className="flex flex-col gap-3 rounded-3xl border border-primary/25 bg-primary/5 p-4 shadow-card sm:flex-row sm:items-center">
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
        <div className="rounded-xl border border-warning/50 bg-warning/10 p-4 text-sm">
          {pendientes} producto{pendientes === 1 ? "" : "s"} esperando señal.
          Se publicará{pendientes === 1 ? "" : "n"} automáticamente.
        </div>
      )}

      {aviso && (
        <div className="flex items-start gap-2 rounded-2xl border border-success/40 bg-success/10 p-4 text-sm text-success animate-fade-in">
          <CircleCheckBig
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{aviso}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cargando ? (
          <div className="col-span-full flex h-64 animate-pulse items-center justify-center rounded-2xl bg-muted">
            <Loader2 className="size-8 animate-spin text-muted-foreground" />
          </div>
        ) : productos.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center rounded-3xl border border-dashed border-border/80 bg-muted/20 py-16 text-muted-foreground">
            <Plus className="mb-3 size-12 opacity-50" aria-hidden="true" />
            <p>Aún no tienes productos</p>
            <Button asChild className="mt-4">
              <Link href="/mi-cuenta/productos/nuevo">
                Agregar primer producto
              </Link>
            </Button>
          </div>
        ) : (
          productos.map((p) => (
            <article
              key={p.id}
              className="overflow-hidden rounded-2xl border border-border/70 bg-card p-2 shadow-card transition-all duration-300 hover:-translate-y-0.5 hover:shadow-premium"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-muted">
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
                  <h3 className="truncate text-lg font-semibold leading-snug">
                    {p.nombre}
                  </h3>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {new Date(p.created_at).toLocaleDateString("es-ES")}
                  </span>
                </div>
                <p className="mb-2 text-2xl font-bold text-primary">
                  {formatoPrecioCup(p.precio_cup)}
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

      {aBorrar && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => !borrando && setABorrar(null)}
            aria-hidden="true"
          />
          <div
            className="relative z-10 w-full max-w-sm rounded-3xl border border-border/70 bg-card p-6 shadow-premium animate-fade-in"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="titulo-borrar"
            aria-describedby="texto-borrar"
          >
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <Trash2 className="size-6" aria-hidden="true" />
            </div>
            <h2
              id="titulo-borrar"
              className="mt-4 text-center text-lg font-bold"
            >
              ¿Eliminar este producto?
            </h2>
            <p
              id="texto-borrar"
              className="mt-2 text-center text-sm text-muted-foreground"
            >
              Se borrará «{aBorrar.nombre}» y su foto. Esta acción no se puede
              deshacer.
            </p>
            {error && (
              <p className="mt-3 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="mt-5 grid grid-cols-2 gap-3">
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
                onClick={() => eliminar(aBorrar)}
                disabled={borrando}
              >
                {borrando ? (
                  <>
                    <Loader2
                      className="mr-2 size-4 animate-spin"
                      aria-hidden="true"
                    />
                    Borrando…
                  </>
                ) : (
                  <>
                    <Trash2 className="mr-2 size-4" aria-hidden="true" />
                    Eliminar
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
