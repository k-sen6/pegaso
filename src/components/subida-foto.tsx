"use client";
/* eslint-disable @next/next/no-img-element */

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type Dispatch,
  type SetStateAction,
  type DragEvent,
} from "react";
import {
  Camera,
  FolderOpen,
  CheckCircle2,
  Loader2,
  Clock,
  ImagePlus,
  ImageOff,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/empty-state";
import { comprimirFoto, formatoPeso } from "@/lib/compresor";
import { MAX_FOTOS_GALERIA_POR_USUARIO } from "@/lib/subida";
import { guardarBlob, leerBlob, borrarBlob } from "@/lib/blob-db";
import { useSesion } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { cn } from "cn";

export interface Subida {
  id: string;
  productoNombre: string;
  productoId: string | null;
  fotoId: string; // clave IndexedDB
  pesoBytes: number;
  ancho: number;
  alto: number;
  estado: "pendiente" | "fallida";
  fechaISO: string;
}

const KEY = "pegaso-subidas";
const SIN_DATOS: Subida[] = [];

let lista: Subida[] = SIN_DATOS;
let hidratado = false;
const subs = new Set<() => void>();

function notificar() {
  subs.forEach((f) => f());
}

function persistir() {
  try {
    localStorage.setItem(KEY, JSON.stringify(lista));
  } catch {
    // sin storage: la cola vive solo en memoria
  }
}

function hidratar() {
  if (hidratado || typeof window === "undefined") return;
  hidratado = true;
  try {
    const crudo = localStorage.getItem(KEY);
    if (crudo) lista = JSON.parse(crudo);
  } catch {
    // corrupto o sin localStorage: cola vacía
  }
}

function nuevoId(): string {
  return `${Date.now().toString(36)}${Math.floor(Math.random() * 1296)
    .toString(36)
    .padStart(2, "0")}`.toUpperCase();
}

export const subirStore = {
  suscribir(fn: () => void) {
    subs.add(fn);
    return () => subs.delete(fn);
  },
  obtener(): Subida[] {
    hidratar();
    return lista;
  },
  agregar(datos: Omit<Subida, "id" | "estado" | "fechaISO">): Subida {
    hidratar();
    const subida: Subida = {
      id: nuevoId(),
      estado: "pendiente",
      fechaISO: new Date().toISOString(),
      ...datos,
    };
    lista = [subida, ...lista];
    persistir();
    notificar();
    return subida;
  },
  quitar(id: string) {
    hidratar();
    const objetivo = lista.find((s) => s.id === id);
    lista = lista.filter((s) => s.id !== id);
    persistir();
    notificar();
    if (objetivo) borrarBlob(objetivo.fotoId).catch(() => {});
  },
  marcarFallida(id: string) {
    hidratar();
    lista = lista.map((s) => (s.id === id ? { ...s, estado: "fallida" as const } : s));
    persistir();
    notificar();
  },
};

/**
 * Envío real a Supabase Storage: sube el blob ya comprimido y registra
 * la fila en `fotos`. Sin backend configurado puede lanzar; la cola local
 * nunca se pierde (el caller reintenta).
 */
function esUuid(v: string | null | undefined): v is string {
  return typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
}
export async function enviarSubida(subida: Subida, blob: Blob): Promise<string> {
  const { supabase } = await import("@/lib/supabase");
  if (!supabase) throw new Error("Sin backend configurado: queda en cola local.");
  const nombre = `${subida.id}.webp`;
  const { error: errSubida } = await supabase.storage
    .from("fotos")
    .upload(nombre, blob, {
      contentType: "image/webp",
      cacheControl: "31536000",
      upsert: true,
    });
  if (errSubida) throw errSubida;
  const { data } = supabase.storage.from("fotos").getPublicUrl(nombre);
  const { error: errFila } = await supabase.from("fotos").insert({
    producto_id: esUuid(subida.productoId) ? subida.productoId : null,
    nombre_producto: subida.productoNombre,
    url: data.publicUrl,
    peso_bytes: subida.pesoBytes,
    ancho: subida.ancho,
    alto: subida.alto,
    estado: "sincronizada",
  });
  if (errFila) throw errFila;
  return data.publicUrl;
}

// ---- Componente UI ----

interface VistaPrevia {
  miniatura: string;
  pesoBytes: number;
  ancho: number;
  alto: number;
}

export function SubirFoto() {
  const subidas = useSyncExternalStore(
    subirStore.suscribir,
    subirStore.obtener,
    () => SIN_DATOS,
  );
  const [vista, setVista] = useState<VistaPrevia | null>(null);
  const [blobActual, setBlobActual] = useState<Blob | null>(null);
  const [nombre, setNombre] = useState("");
  const [comprimiendo, setComprimiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [miniaturas, setMiniaturas] = useState<Record<string, string>>({});
  const [drag, setDrag] = useState(false);
  const [subiendoId, setSubiendoId] = useState<string | null>(null);
  const [productoSel, setProductoSel] = useState<string>("");
  const inputArchivo = useRef<HTMLInputElement>(null);
  const inputCamara = useRef<HTMLInputElement>(null);
  const { session } = useSesion();
  const [catalogo, setCatalogo] = useState<{ id: string; nombre: string }[]>([]);

  useEffect(() => {
    const uid = session?.user.id;
    if (!uid || !supabase) {
      setCatalogo([]);
      return;
    }
    let activo = true;
    supabase
      .from("productos")
      .select("id,nombre")
      .eq("vendedor_id", uid)
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data }) => {
        if (activo) setCatalogo((data ?? []) as { id: string; nombre: string }[]);
      });
    return () => {
      activo = false;
    };
  }, [session?.user.id]);

  const procesar = async (files: FileList | File[]) => {
    const file = Array.from(files)[0];
    if (!file) return;
    setError(null);
    setComprimiendo(true);
    try {
      const res = await comprimirFoto(file);
      setBlobActual(res.blob);
      setVista({
        miniatura: res.miniatura,
        pesoBytes: res.pesoBytes,
        ancho: res.ancho,
        alto: res.alto,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo comprimir la foto.");
      setVista(null);
      setBlobActual(null);
    } finally {
      setComprimiendo(false);
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    procesar(e.dataTransfer.files);
  };

  const guardar = async () => {
    if (!blobActual || !vista) return;
    if (subidas.length >= MAX_FOTOS_GALERIA_POR_USUARIO) {
      setError(`Límite de ${MAX_FOTOS_GALERIA_POR_USUARIO} fotos en cola. Sube o elimina algunas antes de añadir más.`);
      return;
    }
    const fotoId = `foto-${nuevoId()}`;
    await guardarBlob(fotoId, blobActual);
    const producto = catalogo.find((p) => p.id === productoSel);
    subirStore.agregar({
      productoNombre: producto?.nombre ?? (nombre.trim() || "Foto sin título"),
      productoId: productoSel || null,
      fotoId,
      pesoBytes: vista.pesoBytes,
      ancho: vista.ancho,
      alto: vista.alto,
    });
    setVista(null);
    setBlobActual(null);
    setNombre("");
    setProductoSel("");
    setError(null);
  };

  const intentar = async (subida: Subida) => {
    setSubiendoId(subida.id);
    setError(null);
    try {
      const blob = await leerBlob(subida.fotoId);
      if (!blob) throw new Error("La foto no está en el dispositivo.");
      await enviarSubida(subida, blob);
      subirStore.quitar(subida.id);
    } catch (e) {
      setError(
        e instanceof Error ? `${e.message} (sigue en cola)` : "No se pudo subir. Sigue en cola."
      );
      subirStore.marcarFallida(subida.id);
    } finally {
      setSubiendoId(null);
    }
  };

  return (
    <div className="grid gap-6">
      {/* Zona de carga */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
        className={cn(
          "relative flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed p-6 text-center transition-colors sm:p-8",
          drag ? "border-primary bg-primary/10" : "border-border-subtle bg-surface-2",
        )}
      >
        {comprimiendo ? (
          <>
            <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
            <p className="font-medium">Comprimiendo en el teléfono…</p>
            <p className="text-sm text-muted-foreground">0 bytes de red por ahora.</p>
          </>
        ) : vista ? (
          <>
            <img
              src={vista.miniatura}
              alt="Vista previa de la foto comprimida"
              className="max-h-56 w-full max-w-xs rounded-2xl object-cover"
            />
            <p className="text-sm text-muted-foreground">
              {vista.ancho}×{vista.alto}px ·{" "}
              <span className="font-medium text-foreground">{formatoPeso(vista.pesoBytes)}</span>
            </p>
          </>
        ) : (
          <>
            <span className="grid size-14 place-items-center rounded-full bg-primary/10 text-primary">
              <ImagePlus className="size-6" aria-hidden="true" />
            </span>
            <p className="font-medium">
              {drag ? "Suelta la foto aquí" : "Arrastra una foto, o"}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => inputCamara.current?.click()}
              >
                <Camera className="size-4" aria-hidden="true" />
                Hacer foto
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => inputArchivo.current?.click()}
              >
                <FolderOpen className="size-4" aria-hidden="true" />
                Elegir archivo…
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Se optimiza en tu teléfono (normalmente ~150 KB) para ahorrar datos y almacenamiento. Máx. {MAX_FOTOS_GALERIA_POR_USUARIO} fotos en cola.
            </p>
          </>
        )}
      </div>

      <input
        ref={inputCamara}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => procesar(e.target.files ?? [])}
        aria-label="Hacer foto con la cámara"
      />
      <input
        ref={inputArchivo}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => procesar(e.target.files ?? [])}
        aria-label="Seleccionar foto de la galería"
      />

      {error && (
        <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}

      {vista && (
        <div className="flex flex-wrap items-center gap-3">
          <Input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Nombre del producto (opcional)"
            aria-label="Nombre del producto"
            className="max-w-xs flex-1"
          />
          <Select
            value={productoSel}
            onChange={(e) => setProductoSel(e.target.value)}
            aria-label="Producto al que pertenece la foto"
            className="h-12 min-w-[220px] rounded-full border-border-subtle bg-card px-4 text-sm shadow-card"
          >
            <option value="">Sin producto asociado</option>
            {catalogo.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </Select>
          <Button type="button" disabled={!blobActual} onClick={guardar}>
            <CheckCircle2 className="size-4" aria-hidden="true" />
            Añadir a la cola
          </Button>
        </div>
      )}

      {/* Cola de subidas */}
      <div>
        <h3 className="flex items-center gap-2 font-semibold">
          <UploadCloud className="size-5 text-primary" aria-hidden="true" />
          Subidas pendientes
          {subidas.length > 0 && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
              {subidas.length}
            </span>
          )}
        </h3>
        {subidas.length === 0 ? (
          <EmptyState
            className="mt-3"
            titulo="Sin subidas por ahora"
            mensaje="Cuando conectemos Supabase, estas fotos se enviarán solas al volver la señal."
          />
        ) : (
          <ul className="mt-3 grid gap-2.5">
            {subidas.map((subida) => (
              <li
                key={subida.id}
                className="flex items-center gap-3 rounded-2xl bg-card p-3 shadow-card"
              >
                <Miniatura
                  fotoId={subida.fotoId}
                  miniaturas={miniaturas}
                  setMiniaturas={setMiniaturas}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{subida.productoNombre}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatoPeso(subida.pesoBytes)} · {subida.ancho}×{subida.alto}px ·{" "}
                    {new Intl.DateTimeFormat("es-ES", {
                      day: "numeric",
                      month: "short",
                    }).format(new Date(subida.fechaISO))}
                  </p>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
                    subida.estado === "pendiente"
                      ? "bg-warning/10 text-warning"
                      : "bg-destructive/10 text-destructive",
                  )}
                >
                  <Clock className="size-3" aria-hidden="true" />
                  {subida.estado === "pendiente" ? "En cola" : "Falló"}
                </span>
                {subida.estado === "pendiente" ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={subiendoId === subida.id}
                    onClick={() => intentar(subida)}
                  >
                    {subiendoId === subida.id ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <UploadCloud className="size-4" aria-hidden="true" />
                    )}
                    Subir ahora
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={subiendoId === subida.id}
                    onClick={() => intentar(subida)}
                  >
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                      data-invisible={subiendoId !== subida.id}
                    />
                    Reintentar
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => subirStore.quitar(subida.id)}
                  aria-label={`Eliminar subida ${subida.productoNombre}`}
                >
                  <ImageOff className="size-4" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Miniatura({
  fotoId,
  miniaturas,
  setMiniaturas,
}: {
  fotoId: string;
  miniaturas: Record<string, string>;
  setMiniaturas: Dispatch<SetStateAction<Record<string, string>>>;
}) {
  const cacheada = miniaturas[fotoId];
  if (!cacheada) {
    leerBlob(fotoId)
      .then((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        setMiniaturas((m) => ({ ...m, [fotoId]: url }));
      })
      .catch(() => {});
  }
  return cacheada ? (
    <img src={cacheada} alt="" className="size-10 shrink-0 rounded-lg object-cover" />
  ) : (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-2">
      <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden="true" />
    </span>
  );
}
