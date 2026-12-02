"use client";

import { useEffect, useRef, useState } from "react";
import {
  Plus,
  Trash2,
  Edit3,
  Image as ImageIcon,
  Loader2,
  X,
  Camera,
  UploadCloud,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { supabase } from "@/lib/supabase";
import { comprimirFoto, formatoPeso } from "@/lib/compresor";
import { asegurarPerfilVendedor } from "@/lib/auth";
import { subirFoto } from "@/lib/subida";
import { nuevoPendiente, procesarPendientes } from "@/lib/outbox";
import { guardarPendiente, listarPendientes } from "@/lib/db-local";
import { sincronizarCatalogo } from "@/lib/catalogo";
import { rutaLocal } from "@/lib/base";
import { conTiempo, esDuplicado, nuevoId } from "@/lib/ids";
import { formatoPrecioCup } from "@/lib/precio";
import { cn } from "cn";
import { SECTORES, SECTOR_LABELS } from "@/lib/perfil-opciones";

function slugProducto(nombre: string): string {
  const base = nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${base || "producto"}-${Date.now().toString(36)}`;
}

interface ProductoForm {
  nombre: string;
  descripcion: string;
  precio_cup: number;
  sector: string;
  destacado: boolean;
  miniatura: string | null;
  fotoActual: string | null;
  blob: Blob | null;
  cardBlob: Blob | null;
  thumbBlob: Blob | null;
  fotoId: string | null;
  pesoBytes: number;
  pesoCard: number;
  pesoThumb: number;
  pesoOriginal: number;
  ancho: number;
  alto: number;
  quitarFoto: boolean;
}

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

const FORM_VACIO: ProductoForm = {
  nombre: "",
  descripcion: "",
  precio_cup: 0,
  sector: "agroalimentario",
  destacado: false,
  miniatura: null,
  fotoActual: null,
  blob: null,
  cardBlob: null,
  thumbBlob: null,
  fotoId: null,
  pesoBytes: 0,
  pesoCard: 0,
  pesoThumb: 0,
  pesoOriginal: 0,
  ancho: 0,
  alto: 0,
  quitarFoto: false,
};

export default function PanelProductosVendedor({
  mostrarTitulo = true,
}: {
  mostrarTitulo?: boolean;
}) {
  const [productos, setProductos] = useState<ProductoRow[]>([]);
  const [fotos, setFotos] = useState<Map<string, string>>(new Map());
  const [cargando, setCargando] = useState(true);
  const [abierto, setAbierto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductoForm>(FORM_VACIO);
  const [subiendo, setSubiendo] = useState(false);
  const [comprimiendo, setComprimiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [errorImagen, setErrorImagen] = useState<string | null>(null);
  const [pendientes, setPendientes] = useState(0);
  const [arrastrando, setArrastrando] = useState(false);
  const [aBorrar, setABorrar] = useState<ProductoRow | null>(null);
  const [borrando, setBorrando] = useState(false);

  const inputGaleria = useRef<HTMLInputElement>(null);
  const inputCamara = useRef<HTMLInputElement>(null);
  const guardandoRef = useRef(false);
  const borrandoRef = useRef(false);
  const comprimiendoRef = useRef(false);

  useEffect(() => {
    cargar();
  }, []);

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

  // Solo captura Escape para cerrar; no se bloquea el scroll del cuerpo.
  useEffect(() => {
    if (!abierto) return;
    const alEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };
    window.addEventListener("keydown", alEscape);
    return () => window.removeEventListener("keydown", alEscape);
  }, [abierto]);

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
      setCargando(false);
      return;
    }
    const {
      data: { user },
    } = await sb.auth.getUser();
    if (!user) {
      setProductos([]);
      setCargando(false);
      return;
    }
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

  function resetForm() {
    setForm(FORM_VACIO);
    setEditandoId(null);
    setErrorImagen(null);
  }

  function abrirNuevo() {
    resetForm();
    setError(null);
    setAbierto(true);
  }

  function editar(p: ProductoRow) {
    setForm({
      ...FORM_VACIO,
      nombre: p.nombre,
      descripcion: p.descripcion,
      precio_cup: p.precio_cup,
      sector: p.sector,
      destacado: p.destacado,
      fotoActual: fotos.get(p.id) ?? null,
    });
    setEditandoId(p.id);
    setError(null);
    setErrorImagen(null);
    setAbierto(true);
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

  async function handleImagen(file: File) {
    if (comprimiendoRef.current) return;
    comprimiendoRef.current = true;
    setErrorImagen(null);
    setComprimiendo(true);
    try {
      const res = await comprimirFoto(file);
      setForm((prev) => ({
        ...prev,
        blob: res.blob,
        cardBlob: res.cardBlob,
        thumbBlob: res.thumbBlob,
        fotoId: nuevoId(),
        miniatura: res.miniatura,
        pesoBytes: res.pesoBytes,
        pesoCard: res.pesoCard,
        pesoThumb: res.pesoThumb,
        pesoOriginal: res.pesoOriginal,
        ancho: res.ancho,
        alto: res.alto,
        quitarFoto: false,
      }));
    } catch (e) {
      setErrorImagen(
        e instanceof Error ? e.message : "No se pudo procesar la imagen."
      );
    } finally {
      comprimiendoRef.current = false;
      setComprimiendo(false);
    }
  }

  function quitarImagen() {
    setForm((prev) => ({
      ...prev,
      blob: null,
      cardBlob: null,
      thumbBlob: null,
      fotoId: null,
      miniatura: null,
      pesoBytes: 0,
      pesoCard: 0,
      pesoThumb: 0,
      pesoOriginal: 0,
      ancho: 0,
      alto: 0,
      quitarFoto: Boolean(prev.fotoActual),
    }));
    setErrorImagen(null);
  }

  async function guardarProducto() {
    if (guardandoRef.current || comprimiendoRef.current) return;
    if (!form.nombre.trim()) {
      setError("El nombre es obligatorio.");
      return;
    }
    if (!form.precio_cup || form.precio_cup <= 0) {
      setError("El precio debe ser mayor a 0.");
      return;
    }
    const sb = supabase;
    if (!sb) {
      setError("Backend no disponible.");
      return;
    }

    guardandoRef.current = true;
    setSubiendo(true);
    setError(null);
    setAviso(null);

    try {
      const {
        data: { user },
      } = await sb.auth.getUser();
      if (!user) {
        setError("No hay sesión de usuario activa.");
        return;
      }
      let vendedorId: string;
      try {
        vendedorId = await asegurarPerfilVendedor(user, null);
      } catch {
        setError("No se pudo preparar tu perfil de vendedor.");
        return;
      }

      const productoId = editandoId ?? nuevoId();
      const fotoId = form.fotoId ?? (form.blob ? nuevoId() : null);
      const datos = {
        nombre: form.nombre.trim(),
        descripcion: form.descripcion.trim(),
        precio_cup: form.precio_cup,
        sector: form.sector,
        destacado: form.destacado,
        vendedor_id: vendedorId,
        slug: editandoId ? undefined : slugProducto(form.nombre),
      };
      const fotoPendiente =
        form.blob && form.cardBlob && form.thumbBlob
          ? {
              full: form.blob,
              card: form.cardBlob,
              thumb: form.thumbBlob,
              ancho: form.ancho,
              alto: form.alto,
              peso: form.pesoBytes,
              preview: form.miniatura ?? "",
            }
          : undefined;

      if (!navigator.onLine) {
        await guardarPendiente(
          nuevoPendiente(
            editandoId ? "producto-editar" : "producto-crear",
            datos,
            {
              productoId,
              fotoId: fotoId ?? undefined,
              foto: fotoPendiente,
              quitarFoto: form.quitarFoto,
            }
          )
        );
        setPendientes((await listarPendientes()).length);
        resetForm();
        setAbierto(false);
        setAviso(
          "Guardado sin conexión. Se publicará solo cuando vuelva la señal."
        );
        return;
      }

      const urls =
        form.blob && form.cardBlob && form.thumbBlob && fotoId
          ? await conTiempo(
              subirFoto(
                sb,
                user.id,
                {
                  full: form.blob,
                  card: form.cardBlob,
                  thumb: form.thumbBlob,
                },
                `${user.id}/${productoId}-${fotoId}`
              ),
              90000,
              "La subida de la foto tardó demasiado. Revisa la señal e intenta de nuevo."
            )
          : null;
      let errorFoto: string | null = null;

      const productoData = {
        nombre: datos.nombre,
        descripcion: datos.descripcion,
        precio_cup: datos.precio_cup,
        sector: datos.sector,
        destacado: datos.destacado,
        vendedor_id: vendedorId,
      };

      if (editandoId) {
        const { error: errUpdate } = await sb
          .from("productos")
          .update(productoData)
          .eq("id", editandoId);
        if (errUpdate) throw errUpdate;
      } else {
        const { error: err } = await sb.from("productos").insert({
          id: productoId,
          ...productoData,
          slug: datos.slug!,
        });
        if (err && !esDuplicado(err)) throw err;
      }

      if (urls && fotoId) {
        if (editandoId) {
          await sb.from("fotos").delete().eq("producto_id", productoId);
        }
        const { error: errFoto } = await sb.from("fotos").insert({
          id: fotoId,
          producto_id: productoId,
          nombre_producto: datos.nombre,
          url: urls.url,
          card_url: urls.cardUrl,
          thumb_url: urls.thumbUrl,
          peso_bytes: form.pesoBytes,
          ancho: form.ancho,
          alto: form.alto,
          estado: "sincronizada",
        });
        if (errFoto && !esDuplicado(errFoto)) errorFoto = errFoto.message;
      } else if (form.quitarFoto && editandoId) {
        await sb.from("fotos").delete().eq("producto_id", productoId);
      }

      resetForm();
      setAbierto(false);
      await cargar();
      void sincronizarCatalogo(true);

      if (errorFoto) {
        setError(
          `El producto se guardó, pero la foto no: ${errorFoto}. Intenta de nuevo.`
        );
      }
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "No se pudo guardar el producto."
      );
    } finally {
      guardandoRef.current = false;
      setSubiendo(false);
    }
  }

  const preview = form.miniatura ?? form.fotoActual;
  const ocupado = subiendo || comprimiendo;

  function alEnfocar(
    e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) {
    const el = e.currentTarget;
    window.setTimeout(() => {
      el.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 250);
  }

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        {mostrarTitulo && (
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Mis productos</h1>
            <p className="text-muted-foreground">
              Gestiona tu catálogo. Los cambios se reflejan al instante.
            </p>
          </div>
        )}
        <Button
          onClick={abrirNuevo}
          className="btn-premium h-[48px] px-6"
          disabled={subiendo}
        >
          <Plus className="size-5 mr-2" aria-hidden="true" />
          Nuevo producto
        </Button>
      </div>

      {pendientes > 0 && (
        <div className="rounded-xl border border-warning/50 bg-warning/10 p-4 text-sm">
          {pendientes} producto{pendientes === 1 ? "" : "s"} esperando señal.
          Se publicará{pendientes === 1 ? "" : "n"} automáticamente.
        </div>
      )}

      {aviso && !abierto && (
        <div className="rounded-xl border border-success/50 bg-success/10 p-4 text-sm text-success">
          {aviso}
        </div>
      )}

      {error && !abierto && (
        <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-4 text-destructive text-sm">
          {error}
        </div>
      )}

      {/* Lista de productos */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cargando ? (
          <div className="col-span-full flex h-64 animate-pulse items-center justify-center rounded-2xl bg-muted">
            <Loader2 className="size-8 animate-spin text-muted-foreground" />
          </div>
        ) : productos.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center rounded-3xl border border-dashed border-border/80 bg-muted/20 py-16 text-muted-foreground">
            <Plus className="size-12 mb-3 opacity-50" aria-hidden="true" />
            <p>Aún no tienes productos</p>
            <Button onClick={abrirNuevo} className="mt-4">
              Agregar primer producto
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
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 className="font-semibold text-lg leading-snug truncate">
                    {p.nombre}
                  </h3>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {new Date(p.created_at).toLocaleDateString("es-ES")}
                  </span>
                </div>
                <p className="text-2xl font-bold text-primary mb-2">
                  {formatoPrecioCup(p.precio_cup)}
                </p>
                <p className="text-sm text-muted-foreground line-clamp-2 mb-1">
                  {p.descripcion}
                </p>
                <p className="text-xs text-muted-foreground mb-4">
                  {SECTOR_LABELS[p.sector] ?? p.sector}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => editar(p)}
                    className="flex-1"
                  >
                    <Edit3 className="size-4 mr-1" aria-hidden="true" />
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

      {/* Confirmar borrado */}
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
                      className="size-4 mr-2 animate-spin"
                      aria-hidden="true"
                    />
                    Borrando…
                  </>
                ) : (
                  <>
                    <Trash2 className="size-4 mr-2" aria-hidden="true" />
                    Eliminar
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Crear/editar producto: mismo patrón de formulario que el registro */}
      {abierto && (
        <div className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain bg-background/95 backdrop-blur-sm">
          <div
            className="flex min-h-full items-end justify-center sm:items-center sm:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget && !subiendo) setAbierto(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={editandoId ? "Editar producto" : "Nuevo producto"}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-3xl border border-border/70 bg-card shadow-premium animate-fade-in sm:max-w-2xl sm:rounded-3xl"
            >
              {/* Cabecera fija */}
              <div className="sticky top-0 z-10 flex items-center justify-between gap-3 rounded-t-3xl border-b border-border/60 bg-card/90 px-5 py-4 backdrop-blur-xl sm:rounded-t-3xl">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight">
                    {editandoId ? "Editar producto" : "Nuevo producto"}
                  </h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Se publica en tu tienda al guardar.
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => !subiendo && setAbierto(false)}
                  aria-label="Cerrar"
                >
                  <X className="size-5" aria-hidden="true" />
                </Button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!ocupado) guardarProducto();
                }}
                className="product-form-pad px-5 py-5"
              >
                <div className="grid gap-5">
                  <label className="grid gap-2 text-sm">
                    <span className="font-medium">Nombre del producto</span>
                    <Input
                      value={form.nombre}
                      onChange={(e) =>
                        setForm({ ...form, nombre: e.target.value })
                      }
                      onFocus={alEnfocar}
                      placeholder="Ej. Conserva de mango"
                      required
                    />
                  </label>

                  <label className="grid gap-2 text-sm">
                    <span className="font-medium">Sector</span>
                    <Select
                      value={form.sector}
                      onChange={(e) =>
                        setForm({ ...form, sector: e.target.value })
                      }
                      onFocus={alEnfocar}
                    >
                      {SECTORES.map((s) => (
                        <option key={s.valor} value={s.valor}>
                          {s.etiqueta}
                        </option>
                      ))}
                    </Select>
                  </label>

                  <label className="grid gap-2 text-sm">
                    <span className="font-medium">Descripción</span>
                    <Textarea
                      value={form.descripcion}
                      onChange={(e) =>
                        setForm({ ...form, descripcion: e.target.value })
                      }
                      onFocus={alEnfocar}
                      rows={3}
                      placeholder="Describe tu producto..."
                    />
                  </label>

                  <div className="grid min-w-0 gap-4 sm:grid-cols-2">
                    <label className="grid gap-2 text-sm">
                      <span className="font-medium">Precio (CUP)</span>
                      <Input
                        type="number"
                        min="0"
                        inputMode="numeric"
                        value={form.precio_cup}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            precio_cup: Number(e.target.value) || 0,
                          })
                        }
                        onFocus={alEnfocar}
                        placeholder="0"
                      />
                    </label>
                    <label className="flex items-end gap-2 pb-3 text-sm">
                      <input
                        type="checkbox"
                        checked={form.destacado}
                        onChange={(e) =>
                          setForm({ ...form, destacado: e.target.checked })
                        }
                        className="size-4 rounded border text-primary"
                      />
                      <span className="font-medium">Destacar en catálogo</span>
                    </label>
                  </div>

                  {/* Subidor de imagen */}
                  <div className="grid gap-2">
                    <span className="text-sm font-medium">Imagen del producto</span>

                    {preview ? (
                      <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-muted/30 p-3">
                        <img
                          src={preview}
                          alt="Vista previa"
                          className="size-24 shrink-0 rounded-xl border border-border/70 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {form.nombre || "Imagen del producto"}
                          </p>
                          {form.blob ? (
                            <p className="text-xs text-muted-foreground">
                              {form.ancho}×{form.alto}px ·{" "}
                              {formatoPeso(form.pesoOriginal)} →{" "}
                              {formatoPeso(form.pesoBytes)}
                            </p>
                          ) : (
                            <p className="text-xs text-muted-foreground">
                              Imagen actual
                            </p>
                          )}
                          <div className="mt-2 flex gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => inputGaleria.current?.click()}
                            >
                              Cambiar
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-destructive"
                              onClick={quitarImagen}
                            >
                              Quitar
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setArrastrando(true);
                        }}
                        onDragLeave={() => setArrastrando(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setArrastrando(false);
                          const file = e.dataTransfer.files?.[0];
                          if (file) handleImagen(file);
                        }}
                        className={cn(
                          "rounded-2xl border-2 border-dashed p-5 text-center transition-colors",
                          arrastrando
                            ? "border-primary bg-primary/10"
                            : "border-border"
                        )}
                      >
                        {comprimiendo ? (
                          <div className="flex flex-col items-center gap-2 py-2">
                            <Loader2
                              className="size-8 animate-spin text-primary"
                              aria-hidden="true"
                            />
                            <p className="text-sm font-medium">
                              Comprimiendo imagen…
                            </p>
                          </div>
                        ) : (
                          <>
                            <ImageIcon
                              className="mx-auto mb-2 size-10 opacity-40"
                              aria-hidden="true"
                            />
                            <p className="text-sm font-medium">
                              Arrastra una foto o elige una opción
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Se comprime automáticamente antes de subir
                            </p>
                            <div className="mt-3 flex justify-center gap-2">
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => inputCamara.current?.click()}
                              >
                                <Camera
                                  className="size-4 mr-1"
                                  aria-hidden="true"
                                />
                                Cámara
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => inputGaleria.current?.click()}
                              >
                                <UploadCloud
                                  className="size-4 mr-1"
                                  aria-hidden="true"
                                />
                                Galería
                              </Button>
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    <input
                      ref={inputGaleria}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImagen(file);
                        e.target.value = "";
                      }}
                    />
                    <input
                      ref={inputCamara}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImagen(file);
                        e.target.value = "";
                      }}
                    />

                    {errorImagen && (
                      <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
                        {errorImagen}
                      </p>
                    )}
                  </div>

                  {error && (
                    <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
                      {error}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap justify-end gap-3 border-t pt-5">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => !subiendo && setAbierto(false)}
                    disabled={subiendo}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    size="lg"
                    disabled={ocupado || !form.nombre.trim()}
                  >
                    {subiendo ? (
                      <>
                        <Loader2
                          className="size-4 animate-spin mr-2"
                          aria-hidden="true"
                        />
                        Guardando…
                      </>
                    ) : comprimiendo ? (
                      <>
                        <Loader2
                          className="size-4 animate-spin mr-2"
                          aria-hidden="true"
                        />
                        Preparando…
                      </>
                    ) : (
                      <>
                        <CheckCircle2
                          className="size-4 mr-2"
                          aria-hidden="true"
                        />
                        Guardar producto
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
