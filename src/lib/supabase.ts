// Cliente Supabase del frontend (solo claves públicas: URL + anon).
// El service_role JAMÁS se usa ni se empaqueta en el bundle.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { almacenamientoAuth } from "@/lib/auth-storage";
import { ES_APK } from "@/lib/base";
import { obtenerAccessToken } from "@/lib/sesion";
import {
  CLAVE_SESION_AUTH,
  NUBE_CONFIGURADA,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
} from "@/lib/supabase-config";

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

const TIEMPO_RED_MS = 15000;
const TIEMPO_STORAGE_MS = 180000;

function urlDeEntrada(input: RequestInfo | URL): string {
  return typeof input === "string"
    ? input
    : input instanceof URL
      ? input.href
      : input.url;
}

function tiempoDeEspera(input: RequestInfo | URL): number {
  const url = urlDeEntrada(input);
  if (url.includes("/storage/v1/")) return TIEMPO_STORAGE_MS;
  return TIEMPO_RED_MS;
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
    tiempoDeEspera(input)
  );

  return fetch(input, { ...init, signal: controlador.signal }).finally(() => {
    globalThis.clearTimeout(temporizador);
    senalExterna?.removeEventListener("abort", abortar);
  });
};

/**
 * Cliente de auth real (login, logout, recuperación). No se usa para datos:
 * su refresco automático queda desactivado y la app gestiona la renovación en
 * `sesion.ts` con un timeout corto y single-flight.
 */
export const supabaseAuth: SupabaseClient<PegasoTypes> | null =
  NUBE_CONFIGURADA
    ? createClient<PegasoTypes>(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          storage: almacenamientoAuth,
          storageKey: CLAVE_SESION_AUTH,
          persistSession: true,
          autoRefreshToken: false,
          detectSessionInUrl: !ES_APK,
        },
        global: {
          fetch: fetchConTiempo,
        },
      })
    : null;

/**
 * Cliente de datos autenticados. Usa el token en memoria de `sesion.ts` en
 * lugar de auth.getSession(): así ninguna consulta espera a la inicialización
 * de GoTrue ni a un refresco largo.
 */
export const supabase: SupabaseClient<PegasoTypes> | null =
  NUBE_CONFIGURADA
    ? createClient<PegasoTypes>(SUPABASE_URL, SUPABASE_ANON_KEY, {
        accessToken: obtenerAccessToken,
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
        global: {
          fetch: fetchConTiempo,
        },
      })
    : null;

/**
 * Cliente anónimo para catálogo, vendedores y reseñas públicas. Nunca espera
 * sesión ni refresco de auth.
 */
export const supabasePublico: SupabaseClient<PegasoTypes> | null =
  NUBE_CONFIGURADA
    ? createClient<PegasoTypes>(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
        global: {
          fetch: fetchConTiempo,
        },
      })
    : null;

export { NUBE_CONFIGURADA };
