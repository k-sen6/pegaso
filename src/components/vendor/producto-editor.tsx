"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CircleAlert,
  CircleCheckBig,
  CloudOff,
  Loader2,
  PackageSearch,
  Plus,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductoWizard } from "@/components/vendor/producto-wizard";
import { supabase } from "@/lib/supabase";
import { comprimirFoto, formatoPeso } from "@/lib/compresor";
import {
  borrarFotosStorage,
  MAX_FOTO_PESO_BYTES,
  MAX_PRODUCTOS_POR_VENDEDOR,
  subirFoto,
} from "@/lib/subida";
import { nuevoPendiente } from "@/lib/outbox";
import { guardarPendiente } from "@/lib/db-local";
import { invalidarCatalogo, type CondicionProducto } from "@/lib/catalogo";
import { conTiempo, esDuplicado, nuevoId } from "@/lib/ids";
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
  nombre: string;
  descripcion: string;
  moneda: "CUP" | "USD";
  precio_cup: number;
  precio_usd: number | null;
  precio_anterior_cup: number | null;
  precio_anterior_usd: number | null;
  condicion: CondicionProducto | null;
  envio_disponible: boolean;
  garantia_dias: number | null;
  sector: string;
  destacado: boolean;
}

type Resultado =
  | { tipo: "creado"; nombre: string; aviso?: string }
  | { tipo: "editado"; nombre: string; aviso?: string }
  | { tipo: "offline"; nombre: string; aviso?: string };

export function ProductoEditor({ productoId }: { productoId?: string }) {
  const router = useRouter();
  const editando = Boolean(productoId);
  const [form, setForm] = useState<ProductoForm>(FORM_VACIO);
  const [paso, setPaso] = useState(0);
  const [revisando, setRevisando] = useState(false);
  const [direccion, setDireccion] = useState<1 | -1>(1);
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [sinSesion, setSinSesion] = useState(false);
  const [sinPlan, setSinPlan] = useState(false);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [comprimiendo, setComprimiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorImagen, setErrorImagen] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);

  const guardandoRef = useRef(false);
  const comprimiendoRef = useRef(false);
  const publicadoRef = useRef(false);
  const borradorRef = useRef({ form, paso, revisando });

  useEffect(() => {
    borradorRef.current = { form, paso, revisando };
  }, [form, paso, revisando]);

  useEffect(() => {
    let activo = true;

    async function cargar() {
      const sb = supabase;
      if (!sb) {
        if (activo) {
          setErrorCarga("El backend no está disponible ahora mismo.");
          setCargando(false);
        }
        return;
      }

      const respuesta = await conTiempo(
        sb.auth.getSession(),
        30000,
        "No se pudo comprobar la sesión."
      ).catch(() => null);
      if (!activo) return;
      if (!respuesta) {
        setErrorCarga(
          "No se pudo comprobar tu sesión. Revisa la conexión e intenta de nuevo."
        );
        setCargando(false);
        return;
      }
      const user = respuesta.data.session?.user;

      if (!user) {
        setSinSesion(true);
        setCargando(false);
        return;
      }

      setUsuarioId(user.id);

      try {
        const { data: plan, error: errPlan } = await sb
          .from("suscripciones")
          .select("id")
          .eq("vendedor_id", user.id)
          .eq("estado", "activo")
          .gt("vence_en", new Date().toISOString())
          .limit(1)
          .maybeSingle();
        if (errPlan) throw errPlan;
        if (!plan) {
          if (activo) setSinPlan(true);
          return;
        }
        if (activo) setSinPlan(false);

        if (productoId) {
          const vendedorId = user.id;
          const { data, error: errProducto } = await sb
            .from("productos")
            .select(
              "id, nombre, descripcion, moneda, precio_cup, precio_usd, precio_anterior_cup, precio_anterior_usd, condicion, envio_disponible, garantia_dias, sector, destacado"
            )
            .eq("id", productoId)
            .eq("vendedor_id", vendedorId)
            .maybeSingle();

          if (errProducto) throw errProducto;
          if (!data) {
            if (activo) {
              setErrorCarga(
                "No encontramos este producto o no pertenece a tu tienda."
              );
            }
            return;
          }

          const producto = data as ProductoRow;
          const { data: foto } = await sb
            .from("fotos")
            .select("url, thumb_url, created_at")
            .eq("producto_id", productoId)
            .eq("estado", "sincronizada")
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          if (!activo) return;
          setForm({
            ...FORM_VACIO,
            nombre: producto.nombre,
            descripcion: producto.descripcion,
            moneda: producto.moneda === "USD" ? "USD" : "CUP",
            precio_cup: producto.precio_cup,
            precio_usd: Number(producto.precio_usd ?? 0),
            precio_anterior_cup: producto.precio_anterior_cup ?? 0,
            precio_anterior_usd: Number(producto.precio_anterior_usd ?? 0),
            condicion: producto.condicion ?? "",
            envio_disponible: producto.envio_disponible ?? false,
            garantia_dias: producto.garantia_dias ?? 0,
            sector: producto.sector,
            destacado: producto.destacado,
            fotoActual: foto?.thumb_url ?? foto?.url ?? null,
          });
        } else {
          const guardado = await leerBorrador(user.id);
          if (!activo) return;
          if (guardado && formTieneDatos(guardado.form)) {
            setForm({ ...FORM_VACIO, ...guardado.form });
            setPaso(Math.max(0, Math.min(5, guardado.paso)));
            setRevisando(Boolean(guardado.revisando));
          }
        }
      } catch {
        if (activo) {
          setErrorCarga(
            editando
              ? "No se pudo cargar el producto. Revisa la conexión e intenta de nuevo."
              : "No se pudo preparar el editor. Revisa la conexión e intenta de nuevo."
          );
        }
      } finally {
        if (activo) setCargando(false);
      }
    }

    void cargar();
    return () => {
      activo = false;
    };
  }, [productoId, editando]);

  useEffect(() => {
    if (productoId || !usuarioId || subiendo || cargando) return;
    const temporizador = window.setTimeout(() => {
      if (!formTieneDatos(form)) {
        void borrarBorrador(usuarioId);
        return;
      }
      void guardarBorrador(usuarioId, { form, paso, revisando });
    }, 700);
    return () => window.clearTimeout(temporizador);
  }, [productoId, usuarioId, subiendo, cargando, form, paso, revisando]);

  useEffect(() => {
    if (productoId || !usuarioId) return;

    const guardar = () => {
      if (publicadoRef.current) return;
      const actual = borradorRef.current;
      if (formTieneDatos(actual.form)) {
        void guardarBorrador(usuarioId, actual);
      }
    };

    window.addEventListener("pagehide", guardar);
    return () => {
      window.removeEventListener("pagehide", guardar);
      guardar();
    };
  }, [productoId, usuarioId]);

  const cerrar = useCallback(() => {
    if (subiendo) return;
    if (!productoId && usuarioId && formTieneDatos(form)) {
      void guardarBorrador(usuarioId, { form, paso, revisando });
    }
    router.push("/mi-cuenta/productos");
  }, [subiendo, productoId, usuarioId, form, paso, revisando, router]);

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

  async function handleImagen(file: File) {
    if (comprimiendoRef.current) return;
    comprimiendoRef.current = true;
    setErrorImagen(null);
    setComprimiendo(true);
    try {
      const res = await comprimirFoto(file);
      if (res.pesoBytes > MAX_FOTO_PESO_BYTES) {
        throw new Error(
          `La foto quedó en ${formatoPeso(res.pesoBytes)} después de optimizar. El máximo permitido es ${formatoPeso(MAX_FOTO_PESO_BYTES)}; prueba con una imagen más simple.`
        );
      }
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
      setPaso(0);
      setRevisando(false);
      return;
    }
    const precioSeleccionado =
      form.moneda === "USD" ? form.precio_usd : form.precio_cup;
    if (!Number.isFinite(precioSeleccionado) || precioSeleccionado <= 0) {
      setError(`El precio en ${form.moneda} debe ser mayor a 0.`);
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

    try {
      const {
        data: { session },
      } = await sb.auth.getSession();
      const user = session?.user;
      if (!user) {
        setError("No hay sesión de usuario activa.");
        return;
      }

      if (navigator.onLine) {
        const { data: plan, error: errPlan } = await sb
          .from("suscripciones")
          .select("id")
          .eq("vendedor_id", user.id)
          .eq("estado", "activo")
          .gt("vence_en", new Date().toISOString())
          .limit(1)
          .maybeSingle();
        if (errPlan) throw errPlan;
        if (!plan) {
          setSinPlan(true);
          setError(
            "Tu Plan Vendedor no está activo. Renueva para publicar o editar productos."
          );
          return;
        }
      }

      const productoIdFinal = productoId ?? nuevoId();
      const fotoId = form.fotoId ?? (form.blob ? nuevoId() : null);
      const esUsd = form.moneda === "USD";
      const precioActual = esUsd ? form.precio_usd : form.precio_cup;
      const precioAnterior = esUsd
        ? form.precio_anterior_usd
        : form.precio_anterior_cup;
      const redondearUsd = (valor: number) => Math.round(valor * 100) / 100;
      const baseDatos = {
        nombre: form.nombre.trim(),
        descripcion: form.descripcion.trim(),
        moneda: form.moneda,
        precio_cup: esUsd ? 0 : form.precio_cup,
        precio_usd: esUsd ? redondearUsd(form.precio_usd) : null,
        precio_anterior_cup:
          !esUsd && precioAnterior > precioActual ? precioAnterior : null,
        precio_anterior_usd:
          esUsd && precioAnterior > precioActual
            ? redondearUsd(precioAnterior)
            : null,
        condicion: form.condicion || null,
        envio_disponible: form.envio_disponible,
        garantia_dias: form.garantia_dias > 0 ? form.garantia_dias : null,
        sector: form.sector,
        destacado: form.destacado,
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
        const datosOffline = {
          ...baseDatos,
          vendedor_id: user.id,
          slug: productoId ? undefined : slugProducto(form.nombre),
        };
        await guardarPendiente(
          nuevoPendiente(
            productoId ? "producto-editar" : "producto-crear",
            datosOffline,
            {
              productoId: productoIdFinal,
              fotoId: fotoId ?? undefined,
              foto: fotoPendiente,
              quitarFoto: form.quitarFoto,
            }
          )
        );
        publicadoRef.current = true;
        if (usuarioId) await borrarBorrador(usuarioId);
        setResultado({
          tipo: "offline",
          nombre: datosOffline.nombre,
          aviso: "Se publicará automáticamente cuando vuelva la señal.",
        });
        return;
      }

      const vendedorId = user.id;

      if (!productoId) {
        const { count } = await sb
          .from("productos")
          .select("id", { count: "exact", head: true })
          .eq("vendedor_id", vendedorId);
        if ((count ?? 0) >= MAX_PRODUCTOS_POR_VENDEDOR) {
          setError(
            `Llegaste al límite de ${MAX_PRODUCTOS_POR_VENDEDOR} productos por tienda. Borra uno que no uses para publicar otro.`
          );
          return;
        }
      }

      const datos = {
        ...baseDatos,
        vendedor_id: vendedorId,
        slug: productoId ? undefined : slugProducto(form.nombre),
      };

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
                `${user.id}/${productoIdFinal}-${fotoId}`
              ),
              90000,
              "La subida de la foto tardó demasiado. Revisa la señal e intenta de nuevo."
            )
          : null;

      let errorFoto: string | null = null;
      const productoData = {
        nombre: datos.nombre,
        descripcion: datos.descripcion,
        moneda: datos.moneda,
        precio_cup: datos.precio_cup,
        precio_usd: datos.precio_usd,
        precio_anterior_cup: datos.precio_anterior_cup,
        precio_anterior_usd: datos.precio_anterior_usd,
        condicion: datos.condicion,
        envio_disponible: datos.envio_disponible,
        garantia_dias: datos.garantia_dias,
        sector: datos.sector,
        destacado: datos.destacado,
        vendedor_id: vendedorId,
      };

      if (productoId) {
        const { error: errUpdate } = await sb
          .from("productos")
          .update(productoData)
          .eq("id", productoId);
        if (errUpdate) throw errUpdate;
      } else {
        const { error: err } = await sb.from("productos").insert({
          id: productoIdFinal,
          ...productoData,
          slug: datos.slug!,
        });
        if (err && !esDuplicado(err)) throw err;
      }

      if (urls && fotoId) {
        if (productoId) {
          const { data: prev } = await sb
            .from("fotos")
            .select("url, card_url, thumb_url")
            .eq("producto_id", productoIdFinal);
          await sb.from("fotos").delete().eq("producto_id", productoIdFinal);
          await borrarFotosStorage(
            sb,
            (prev ?? []).flatMap((f) => [f.url, f.card_url, f.thumb_url])
          );
        }
        const { error: errFoto } = await sb.from("fotos").insert({
          id: fotoId,
          producto_id: productoIdFinal,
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
      } else if (form.quitarFoto && productoId) {
        const { data: prev } = await sb
          .from("fotos")
          .select("url, card_url, thumb_url")
          .eq("producto_id", productoIdFinal);
        await sb.from("fotos").delete().eq("producto_id", productoIdFinal);
        await borrarFotosStorage(
          sb,
          (prev ?? []).flatMap((f) => [f.url, f.card_url, f.thumb_url])
        );
      }

      publicadoRef.current = true;
      if (!productoId && usuarioId) await borrarBorrador(usuarioId);
      invalidarCatalogo();
      setResultado({
        tipo: productoId ? "editado" : "creado",
        nombre: datos.nombre,
        aviso: errorFoto
          ? `El producto se guardó, pero la foto no: ${errorFoto}. Intenta de nuevo desde la edición.`
          : undefined,
      });
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "No se pudo guardar el producto."
      );
    } finally {
      guardandoRef.current = false;
      setSubiendo(false);
    }
  }

  function publicarOtro() {
    publicadoRef.current = false;
    setForm(FORM_VACIO);
    setPaso(0);
    setRevisando(false);
    setDireccion(1);
    setError(null);
    setErrorImagen(null);
    setResultado(null);
    if (usuarioId) void borrarBorrador(usuarioId);
  }

  if (cargando) {
    return (
      <EstadoEditor
        icono={<Loader2 className="size-7 animate-spin" aria-hidden="true" />}
        titulo={editando ? "Cargando producto" : "Preparando editor"}
        detalle="Estamos preparando todo para que publiques sin distracciones."
      />
    );
  }

  if (sinSesion) {
    return (
      <EstadoEditor
        icono={<PackageSearch className="size-7" aria-hidden="true" />}
        titulo="Inicia sesión para publicar"
        detalle="Entra a tu cuenta para crear o editar productos."
        acciones={
          <>
            <Button asChild size="lg">
              <Link href="/entrar">Iniciar sesión</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/mi-cuenta/productos">Volver</Link>
            </Button>
          </>
        }
      />
    );
  }

  if (sinPlan) {
    return (
      <EstadoEditor
        icono={<Sparkles className="size-7" aria-hidden="true" />}
        titulo="Activa tu Plan Vendedor"
        detalle="Para publicar o editar productos necesitas un Plan Vendedor activo. Si ya enviaste tu pago, espera la aprobación."
        acciones={
          <>
            <Button asChild size="lg">
              <Link href="/vender">Ver Plan Vendedor</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/mi-cuenta">Volver a mi cuenta</Link>
            </Button>
          </>
        }
      />
    );
  }

  if (errorCarga) {
    return (
      <EstadoEditor
        icono={<CircleAlert className="size-7" aria-hidden="true" />}
        titulo={editando ? "Producto no disponible" : "No pudimos abrir el editor"}
        detalle={errorCarga}
        acciones={
          <>
            <Button size="lg" onClick={() => window.location.reload()}>
              Reintentar
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/mi-cuenta/productos">Volver a mis productos</Link>
            </Button>
          </>
        }
      />
    );
  }

  if (resultado) {
    const esOffline = resultado.tipo === "offline";
    const esEdicion = resultado.tipo === "editado";
    return (
      <EstadoEditor
        icono={
          esOffline ? (
            <CloudOff className="size-7" aria-hidden="true" />
          ) : (
            <CircleCheckBig className="size-7" aria-hidden="true" />
          )
        }
        tono={esOffline ? "aviso" : "exito"}
        titulo={
          esOffline
            ? "Guardado sin conexión"
            : esEdicion
              ? "Cambios guardados"
              : "Producto publicado"
        }
        detalle={
          esOffline
            ? `«${resultado.nombre}» se publicará automáticamente cuando vuelva la señal.`
            : esEdicion
              ? `«${resultado.nombre}» se actualizó correctamente.`
              : `«${resultado.nombre}» ya está en tu catálogo.`
        }
        aviso={resultado.aviso}
        acciones={
          <>
            <Button
              size="lg"
              onClick={() => router.push("/mi-cuenta/productos")}
            >
              Ver mis productos
            </Button>
            {!esEdicion && (
              <Button size="lg" variant="outline" onClick={publicarOtro}>
                <Plus className="size-4" aria-hidden="true" />
                Publicar otro
              </Button>
            )}
          </>
        }
      />
    );
  }

  return (
    <ProductoWizard
      editando={editando}
      paso={paso}
      revisando={revisando}
      direccion={direccion}
      form={form}
      preview={form.miniatura ?? form.fotoActual}
      error={error}
      errorImagen={errorImagen}
      comprimiendo={comprimiendo}
      subiendo={subiendo}
      onCerrar={cerrar}
      onCambiar={actualizarForm}
      onContinuar={continuarPaso}
      onAtras={atrasPaso}
      onEditarPaso={editarPaso}
      onPublicar={() => void guardarProducto()}
      onImagen={(file) => void handleImagen(file)}
      onQuitarImagen={quitarImagen}
    />
  );
}

export function EstadoEditor({
  icono,
  titulo,
  detalle,
  aviso,
  acciones,
  tono = "neutro",
}: {
  icono: ReactNode;
  titulo: string;
  detalle: string;
  aviso?: string;
  acciones?: ReactNode;
  tono?: "neutro" | "exito" | "aviso";
}) {
  const color =
    tono === "exito"
      ? "bg-success/10 text-success"
      : tono === "aviso"
        ? "bg-warning/10 text-warning"
        : "bg-primary/10 text-primary";

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-5 py-10">
      <div className="w-full max-w-md text-center">
        <div className={`mx-auto grid size-16 place-items-center rounded-full ${color}`}>
          {icono}
        </div>
        <h1 className="mt-5 text-2xl font-semibold tracking-[-0.035em]">
          {titulo}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {detalle}
        </p>
        {aviso && (
          <p className="mt-4 rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
            {aviso}
          </p>
        )}
        {acciones && (
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            {acciones}
          </div>
        )}
        <p className="mt-8 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Sparkles className="size-3.5" aria-hidden="true" />
          Pegaso
        </p>
      </div>
    </div>
  );
}
