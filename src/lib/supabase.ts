// Cliente Supabase del frontend (solo claves públicas: URL + anon).
// El service_role JAMÁS se usa ni se empaqueta en el bundle.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { almacenamientoAuth } from "@/lib/auth-storage";
import { ES_APK } from "@/lib/base";

type Tabla<Row> = {
  Row: Row;
  Insert: Partial<Row> & { producto_id?: string | null };
  Update: Partial<Row>;
  Relationships: [];
};

type Vista<Row> = {
  Row: Row;
  Relationships: [];
};

export interface PegasoTypes {
  public: {
    Tables: {
      vendedores: Tabla<{
        id: string;
        slug: string;
        nombre: string;
        sector: string;
        provincia: string;
        municipio: string;
        descripcion: string;
        verificacion: string;
        foto_url: string | null;
        telefono: string | null;
        direccion: string | null;
        lat: number | null;
        lng: number | null;
        created_at: string;
        updated_at: string;
      }>;
      productos: Tabla<{
        id: string;
        slug: string;
        nombre: string;
        descripcion: string;
        moneda: "CUP" | "USD";
        precio_cup: number;
        precio_usd: number | null;
        sector: string;
        destacado: boolean;
        hue: number;
        vendedor_id: string;
        created_at: string;
        updated_at: string;
        precio_anterior_cup: number | null;
        precio_anterior_usd: number | null;
        condicion: "nuevo" | "usado" | "reacondicionado" | null;
        valoracion_promedio: number | null;
        valoraciones_count: number;
        envio_disponible: boolean;
        garantia_dias: number | null;
        etiquetas: string[];
      }>;
      fotos: Tabla<{
        id: string;
        producto_id: string | null;
        nombre_producto: string;
        url: string | null;
        thumb_url: string | null;
        card_url: string | null;
        peso_bytes: number;
        ancho: number;
        alto: number;
        estado: string;
        created_at: string;
      }>;
      reservas: Tabla<{
        id: string;
        producto_slug: string;
        modo: string;
        estado: string;
        sincronizado: boolean;
        created_at: string;
      }>;
      perfiles: Tabla<{
        id: string;
        nombre: string;
        telefono: string | null;
        created_at: string;
        updated_at: string;
      }>;
      administradores: Tabla<{
        user_id: string;
        creado_en: string;
      }>;
      pagos: Tabla<{
        id: string;
        vendedor_id: string;
        monto_cup: number;
        metodo: string;
        referencia: string | null;
        comprobante_url: string | null;
        estado: "pendiente" | "aprobado" | "rechazado";
        nota_admin: string | null;
        creado_en: string;
        revisado_en: string | null;
        revisado_por: string | null;
      }>;
      suscripciones: Tabla<{
        id: string;
        vendedor_id: string;
        pago_id: string | null;
        estado: "activo" | "vencido" | "cancelado";
        inicio_en: string;
        vence_en: string;
        creado_en: string;
      }>;
      resenas: Tabla<{
        id: string;
        producto_id: string;
        usuario_id: string;
        calificacion: number;
        creado_en: string;
        actualizado_en: string;
      }>;
    };
    Views: {
      catalogo_productos: Vista<{
        id: string;
        slug: string;
        nombre: string;
        descripcion: string;
        moneda: "CUP" | "USD";
        precio_cup: number;
        precio_usd: number | null;
        sector: string;
        destacado: boolean;
        hue: number;
        vendedor_id: string;
        created_at: string;
        updated_at: string;
        precio_anterior_cup: number | null;
        precio_anterior_usd: number | null;
        condicion: string | null;
        valoracion_promedio: number | null;
        valoraciones_count: number;
        envio_disponible: boolean;
        garantia_dias: number | null;
        etiquetas: string[];
        busqueda: string | null;
        vendedor_slug: string;
        vendedor_nombre: string;
        vendedor_sector: string;
        provincia: string;
        municipio: string;
        vendedor_descripcion: string;
        verificacion: string;
        vendedor_foto_url: string | null;
        telefono: string | null;
        direccion: string | null;
        lat: number | null;
        lng: number | null;
        vendedor_created_at: string;
        foto_thumb: string | null;
        foto_card: string | null;
        foto_full: string | null;
      }>;
      catalogo_provincias: Vista<{
        provincia: string;
        productos: number;
      }>;
      catalogo_vendedores: Vista<{
        id: string;
        slug: string;
        nombre: string;
        sector: string;
        provincia: string;
        municipio: string;
        descripcion: string;
        verificacion: string;
        foto_url: string | null;
        telefono: string | null;
        direccion: string | null;
        lat: number | null;
        lng: number | null;
        created_at: string;
        updated_at: string;
        productos_count: number;
      }>;
    };
    Functions: {
      eliminar_mi_cuenta: { Args: Record<string, never>; Returns: null };
      es_admin: { Args: { uid: string }; Returns: boolean };
      plan_activo: { Args: { uid: string }; Returns: boolean };
      aprobar_pago: { Args: { pago_id: string }; Returns: null };
      rechazar_pago: {
        Args: { pago_id: string; nota?: string | null };
        Returns: null;
      };
      listar_pagos_admin: {
        Args: Record<string, never>;
        Returns: Array<{
          pago_id: string;
          vendedor_id: string;
          email: string | null;
          nombre_cuenta: string;
          tienda_nombre: string;
          tienda_slug: string;
          telefono: string | null;
          direccion: string | null;
          provincia: string;
          municipio: string;
          monto_cup: number;
          metodo: string;
          referencia: string | null;
          comprobante_url: string | null;
          estado: "pendiente" | "aprobado" | "rechazado";
          nota_admin: string | null;
          creado_en: string;
          revisado_en: string | null;
          vence_en: string | null;
          plan_activo: boolean;
        }>;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

// Claves públicas de Supabase (la anon está diseñada para el cliente).
const url =
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://guptzbnzkprdrgilrdrx.supabase.co";
const anon =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd1cHR6Ym56a3ByZHJnaWxyZHJ4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQwMTc0NDcsImV4cCI6MjEwOTU5MzQ0N30.-lIwFwPSCOp77QiiemTJL8PlR6fPaa3ir4-T-GnSpiE";

const TIEMPO_RED_MS = 60000;
const TIEMPO_STORAGE_MS = 180000;

function esSubidaStorage(input: RequestInfo | URL): boolean {
  const url =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.href
        : input.url;
  return url.includes("/storage/v1/");
}

const fetchConTiempo: typeof fetch = (input, init) => {
  const controlador = new AbortController();
  const senalExterna = init?.signal;
  const abortar = () => controlador.abort();

  if (senalExterna) {
    if (senalExterna.aborted) controlador.abort();
    else senalExterna.addEventListener("abort", abortar, { once: true });
  }

  const temporizador = globalThis.setTimeout(
    abortar,
    esSubidaStorage(input) ? TIEMPO_STORAGE_MS : TIEMPO_RED_MS
  );

  return fetch(input, { ...init, signal: controlador.signal }).finally(() => {
    globalThis.clearTimeout(temporizador);
    senalExterna?.removeEventListener("abort", abortar);
  });
};

/** null sin backend configurado → la PWA sigue 100% offline con mocks. */
export const supabase: SupabaseClient<PegasoTypes> | null =
  url && anon
    ? createClient<PegasoTypes>(url, anon, {
        auth: {
          storage: almacenamientoAuth,
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: !ES_APK,
        },
        global: {
          fetch: fetchConTiempo,
        },
      })
    : null;

export const NUBE_CONFIGURADA = Boolean(supabase);
