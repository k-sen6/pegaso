"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CircleCheckBig,
  Edit3,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductoWizard } from "@/components/vendor/producto-wizard";
import { supabase } from "@/lib/supabase";
import { comprimirFoto } from "@/lib/compresor";
import { asegurarPerfilVendedor } from "@/lib/auth";
import { subirFoto } from "@/lib/subida";
import { nuevoPendiente, procesarPendientes } from "@/lib/outbox";
import { guardarPendiente, listarPendientes } from "@/lib/db-local";
import { sincronizarCatalogo } from "@/lib/catalogo";
import { rutaLocal } from "@/lib/base";
import { conTiempo, esDuplicado, nuevoId } from "@/lib/ids";
import { formatoPrecioCup } from "@/lib/precio";
import { SECTOR_LABELS } from "@/lib/perfil-opciones";
import {
  FORM_VACIO,
  formTieneDatos,
  validarPaso,
  type ProductoForm,
} from "@/lib/producto-form";
import {
  borrarBorrador,
  guardarBorrador,
  leerBorrador,
  type BorradorProducto,
} from "@/lib/borrador-producto";

function slugProducto(nombre: string): string {
  const base = nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${base || "producto"}-${Date.now().toString(36)}`;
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
  const [aBorrar, setABorrar] = useState<ProductoRow | null>(null);
  const [borrando, setBorrando] = useState(false);
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [paso, setPaso] = useState(0);
  const [revisando, setRevisando] = useState(false);
  const [direccion, setDireccion] = useState<1 | -1>(1);
  const [borrador, setBorrador] = useState<BorradorProducto | null>(null);
  const [exito, setExito] = useState<{
    titulo: string;
    detalle: string;
  } | null>(null);

  const guardandoRef = useRef(false);
  const borrandoRef = useRef(false);
  const comprimiendoRef = useRef(false);

  const cerrarWizard = useCallback(() => {
    if (subiendo) return;
    if (!editandoId && usuarioId && formTieneDatos(form)) {
      const actual: BorradorProducto = {
        form,
        paso,
        revisando,
        actualizado: Date.now(),
      };
      void guardarBorrador(usuarioId, { form, paso, revisando });
      setBorrador(actual);
    }
    setAbierto(false);
    setError(null);
  }, [subiendo, editandoId, usuarioId, form, paso, revisando]);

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
    if (!abierto || editandoId || !usuarioId || subiendo) return;
    const temporizador = window.setTimeout(() => {
      if (!formTieneDatos(form)) {
        void borrarBorrador(usuarioId);
        return;
      }
      void guardarBorrador(usuarioId, { form, paso, revisando });
    }, 700);
    return () => window.clearTimeout(temporizador);
  }, [abierto, editandoId, usuarioId, subiendo, form, paso, revisando]);

  useEffect(() => {
    if (!exito) return;
    const temporizador = window.setTimeout(() => setExito(null), 4500);
    return () => window.clearTimeout(temporizador);
  }, [exito]);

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
      if (e.key === "Escape") cerrarWizard();
    };
    window.addEventListener("keydown", alEscape);
    return () => window.removeEventListener("keydown", alEscape);
  }, [abierto, cerrarWizard]);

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

  function resetForm() {
    setForm(FORM_VACIO);
    setEditandoId(null);
    setErrorImagen(null);
    setPaso(0);
    setRevisando(false);
    setDireccion(1);
    if (usuarioId) {
      setBorrador(null);
      void borrarBorrador(usuarioId);
    }
  }

  function continuarBorrador() {
    if (!borrador) return;
    setForm(borrador.form);
    setPaso(Math.max(0, Math.min(5, borrador.paso)));
    setRevisando(Boolean(borrador.revisando));
    setDireccion(1);
    setBorrador(null);
    setError(null);
    setErrorImagen(null);
    setAviso(null);
    setAbierto(true);
  }

  function descartarBorrador() {
    if (usuarioId) void borrarBorrador(usuarioId);
    setBorrador(null);
    setAviso("Borrador descartado.");
  }

  function abrirNuevo() {
    if (borrador) {
      continuarBorrador();
      return;
    }
    resetForm();
    setError(null);
    setAviso(null);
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
    setPaso(0);
    setRevisando(false);
    setDireccion(1);
    setAviso(null);
    setAbierto(true);
  }

  function actualizarForm(parcial: Partial<ProductoForm>) {
    setForm((prev) => ({ ...prev, ...parcial }));
    setError(null);
  }

  function continuarPaso() {
    if (subiendo) return;
    const mensaje = validarPaso(paso, form);
    if (mensaje) {
      setError(mensaje);
      return;
    }
    setError(null);
    setDireccion(1);
    if (paso < 5) setPaso(paso + 1);
    else setRevisando(true);
  }

  function atrasPaso() {
    if (subiendo) return;
    setError(null);
    if (revisando) {
      setDireccion(-1);
      setRevisando(false);
      setPaso(5);
      return;
    }
    if (paso > 0) {
      setDireccion(-1);
      setPaso(paso - 1);
    }
  }

  function editarPaso(destino: number) {
    if (subiendo) return;
    setError(null);
    setDireccion(destino < paso ? -1 : 1);
    setRevisando(false);
    setPaso(Math.max(0, Math.min(5, destino)));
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
    const eraEdicion = Boolean(editandoId);
    if (!form.nombre.trim()) {
      setError("El nombre es obligatorio.");
      setPaso(0);
      setRevisando(false);
      return;
    }
    if (!form.precio_cup || form.precio_cup <= 0) {
      setError("El precio debe ser mayor a 0.");
      setPaso(3);
      setRevisando(false);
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
      setExito({
        titulo: eraEdicion ? "Cambios guardados" : "Producto publicado",
        detalle: eraEdicion
          ? `${datos.nombre} se actualizó correctamente.`
          : `${datos.nombre} ya está en tu catálogo.`,
      });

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

      {borrador && !abierto && (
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

      {aviso && !abierto && (
        <div className="flex items-start gap-2 rounded-2xl border border-success/40 bg-success/10 p-4 text-sm text-success animate-fade-in">
          <CircleCheckBig
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{aviso}</span>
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

      {/* Asistente de creación / edición */}
      {abierto && (
        <ProductoWizard
          editando={Boolean(editandoId)}
          paso={paso}
          revisando={revisando}
          direccion={direccion}
          form={form}
          preview={preview}
          error={error}
          errorImagen={errorImagen}
          comprimiendo={comprimiendo}
          subiendo={subiendo}
          onCerrar={cerrarWizard}
          onCambiar={actualizarForm}
          onContinuar={continuarPaso}
          onAtras={atrasPaso}
          onEditarPaso={editarPaso}
          onPublicar={() => void guardarProducto()}
          onImagen={(file) => void handleImagen(file)}
          onQuitarImagen={quitarImagen}
        />
      )}

      {exito && (
        <div className="fixed inset-x-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-[80] mx-auto max-w-md animate-fade-in">
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-3 rounded-2xl border border-success/30 bg-card/95 p-3.5 shadow-float backdrop-blur-xl"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-success/10 text-success">
              <CircleCheckBig className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{exito.titulo}</p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {exito.detalle}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setExito(null)}
              aria-label="Cerrar confirmación"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
