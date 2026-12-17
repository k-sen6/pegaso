"use client";

import type { Session } from "@supabase/supabase-js";
import { almacenamientoAuth } from "@/lib/auth-storage";
import {
  CLAVE_SESION_AUTH,
  NUBE_CONFIGURADA,
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
} from "@/lib/supabase-config";

const MARGEN_REFRESCO_S = 60;
const TIEMPO_REFRESCO_MS = 7000;
const COOLDOWN_FALLO_MS = 15000;

export const ERROR_SESION_SIN_CONEXION =
  "No se pudo comprobar tu sesión. Revisa la conexión e intenta de nuevo.";

type Oyente = (sesion: Session | null) => void;

const oyentes = new Set<Oyente>();
let sesion: Session | null = null;
let hidratada = false;
let hidratacion: Promise<Session | null> | null = null;
let version = 0;
let refresco: Promise<Session | null> | null = null;
let falloHasta = 0;

function esSesionValida(valor: unknown): valor is Session {
  if (!valor || typeof valor !== "object") return false;
  const s = valor as Partial<Session>;
  return (
    typeof s.access_token === "string" &&
    typeof s.refresh_token === "string" &&
    typeof s.expires_at === "number" &&
    Boolean(s.user)
  );
}

function parsearSesion(bruto: string | null): Session | null {
  if (!bruto) return null;
  try {
    const dato: unknown = JSON.parse(bruto);
    return esSesionValida(dato) ? dato : null;
  } catch {
    return null;
  }
}

function iguales(a: Session | null, b: Session | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.access_token === b.access_token &&
    a.refresh_token === b.refresh_token &&
    a.expires_at === b.expires_at &&
    a.user?.id === b.user?.id
  );
}

function notificar(): void {
  oyentes.forEach((oyente) => {
    try {
      oyente(sesion);
    } catch {
      // Un oyente roto no debe afectar al resto de la app.
    }
  });
}

function aplicarSesion(nueva: Session | null): void {
  const anterior = sesion;
  sesion = nueva;
  hidratada = true;
  if (nueva) falloHasta = 0;
  if (!iguales(anterior, nueva)) {
    version += 1;
    notificar();
  }
}

function necesitaRefresco(actual: Session): boolean {
  if (!actual.expires_at) return true;
  return actual.expires_at * 1000 - Date.now() < MARGEN_REFRESCO_S * 1000;
}

function tokenVigente(actual: Session | null): boolean {
  if (!actual?.expires_at) return false;
  return actual.expires_at * 1000 > Date.now();
}

function normalizarRespuesta(
  data: unknown,
  anterior: Session
): Session | null {
  if (!data || typeof data !== "object") return null;
  const d = data as {
    access_token?: unknown;
    refresh_token?: unknown;
    expires_in?: unknown;
    expires_at?: unknown;
    token_type?: unknown;
    user?: unknown;
  };
  if (
    typeof d.access_token !== "string" ||
    typeof d.refresh_token !== "string"
  ) {
    return null;
  }
  const expiresIn =
    typeof d.expires_in === "number" ? d.expires_in : 3600;
  const expiresAt =
    typeof d.expires_at === "number"
      ? d.expires_at
      : Math.floor(Date.now() / 1000) + expiresIn;
  const user =
    d.user && typeof d.user === "object"
      ? (d.user as Session["user"])
      : anterior.user;
  return {
    access_token: d.access_token,
    refresh_token: d.refresh_token,
    token_type: "bearer",
    expires_in: expiresIn,
    expires_at: expiresAt,
    user,
  };
}

function limpiarSesionPersistida(): void {
  const anterior = sesion;
  sesion = null;
  hidratada = true;
  falloHasta = 0;
  version += 1;
  if (anterior !== null) notificar();
  void almacenamientoAuth.removeItem(CLAVE_SESION_AUTH).catch(() => {});
}

async function ejecutarRefresco(actual: Session): Promise<Session | null> {
  const controlador = new AbortController();
  const temporizador = globalThis.setTimeout(
    () => controlador.abort(),
    TIEMPO_REFRESCO_MS
  );
  const versionInicio = version;

  try {
    const respuesta = await fetch(
      `${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ refresh_token: actual.refresh_token }),
        signal: controlador.signal,
      }
    );

    if (!respuesta.ok) {
      if (
        respuesta.status === 400 ||
        respuesta.status === 401 ||
        respuesta.status === 403
      ) {
        limpiarSesionPersistida();
        throw new Error("Tu sesión venció. Inicia sesión de nuevo.");
      }
      throw new Error(ERROR_SESION_SIN_CONEXION);
    }

    const nueva = normalizarRespuesta(await respuesta.json(), actual);
    if (!nueva) throw new Error(ERROR_SESION_SIN_CONEXION);

    // Si mientras tanto hubo un cierre de sesión o un login distinto, no
    // resucitar la sesión vieja.
    if (
      version !== versionInicio ||
      !sesion ||
      sesion.refresh_token !== actual.refresh_token
    ) {
      return sesion;
    }

    sesion = nueva;
    hidratada = true;
    falloHasta = 0;
    version += 1;
    notificar();
    void almacenamientoAuth
      .setItem(CLAVE_SESION_AUTH, JSON.stringify(nueva))
      .catch(() => {});
    return nueva;
  } catch (error) {
    if (sesion) {
      falloHasta = Date.now() + COOLDOWN_FALLO_MS;
    }
    throw error;
  } finally {
    globalThis.clearTimeout(temporizador);
  }
}

export function obtenerSesionActual(): Session | null {
  return sesion;
}

export function suscribirSesion(oyente: Oyente): () => void {
  oyentes.add(oyente);
  if (hidratada) {
    try {
      oyente(sesion);
    } catch {
      // Ignorar oyentes rotos.
    }
  }
  return () => {
    oyentes.delete(oyente);
  };
}

/**
 * Lee la sesión persistida una sola vez. No hace red: el refresco del token
 * queda fuera de la hidratación para que la UI no espere a Supabase Auth.
 */
export function hidratarSesion(forzar = false): Promise<Session | null> {
  if (hidratada && !forzar) return Promise.resolve(sesion);
  if (hidratacion) return hidratacion;

  const versionInicio = version;
  hidratacion = (async () => {
    let leida: Session | null = null;
    try {
      const bruto = await almacenamientoAuth.getItem(CLAVE_SESION_AUTH);
      leida = parsearSesion(bruto);
      if (bruto && !leida) {
        void almacenamientoAuth.removeItem(CLAVE_SESION_AUTH).catch(() => {});
      }
    } catch {
      leida = null;
    }

    if (version === versionInicio) {
      const anterior = sesion;
      sesion = leida;
      hidratada = true;
      if (!iguales(anterior, leida)) notificar();
    } else {
      hidratada = true;
    }
    return sesion;
  })().finally(() => {
    hidratacion = null;
  });

  return hidratacion;
}

/** Sincroniza una sesión emitida por supabase-auth (login, logout, initial). */
export function fijarSesionExterna(
  nueva: Session | null,
  evento: string
): void {
  if (!nueva) {
    if (evento === "SIGNED_OUT") {
      const anterior = sesion;
      sesion = null;
      hidratada = true;
      falloHasta = 0;
      version += 1;
      if (anterior !== null) notificar();
    }
    return;
  }
  if (!esSesionValida(nueva)) return;

  // Un INITIAL_SESSION viejo no debe pisar una sesión ya refrescada o nueva.
  if (
    sesion &&
    sesion.user?.id === nueva.user?.id &&
    (nueva.expires_at ?? 0) < (sesion.expires_at ?? 0)
  ) {
    return;
  }
  aplicarSesion(nueva);
}

export function fijarSesion(
  nueva: Session | null,
  opciones: { persistir?: boolean } = {}
): void {
  if (nueva && !esSesionValida(nueva)) nueva = null;
  if (
    nueva &&
    sesion &&
    sesion.user?.id === nueva.user?.id &&
    (nueva.expires_at ?? 0) < (sesion.expires_at ?? 0)
  ) {
    return;
  }
  aplicarSesion(nueva);
  if (opciones.persistir) {
    if (nueva) {
      void almacenamientoAuth
        .setItem(CLAVE_SESION_AUTH, JSON.stringify(nueva))
        .catch(() => {});
    } else {
      void almacenamientoAuth.removeItem(CLAVE_SESION_AUTH).catch(() => {});
    }
  }
}

export function renovarSesion(): Promise<Session | null> {
  if (!NUBE_CONFIGURADA) return Promise.resolve(null);
  if (refresco) return refresco;

  const actual = sesion;
  if (!actual?.refresh_token) return Promise.resolve(null);
  if (falloHasta > Date.now()) {
    return Promise.reject(new Error(ERROR_SESION_SIN_CONEXION));
  }

  refresco = ejecutarRefresco(actual).finally(() => {
    refresco = null;
  });
  return refresco;
}

/**
 * Token para las peticiones privadas. Sólo espera red si el token está por
 * vencer o vencido; si el refresco falla pero el access token sigue vigente,
 * deja intentar la petición con él. Si ya venció y no hay red, falla rápido.
 */
export async function obtenerAccessToken(): Promise<string | null> {
  if (!NUBE_CONFIGURADA) return null;
  const actual = await hidratarSesion();
  if (!actual) return null;
  if (!necesitaRefresco(actual)) return actual.access_token;

  try {
    const renovada = await renovarSesion();
    return renovada?.access_token ?? null;
  } catch (error) {
    const vigente = sesion;
    if (tokenVigente(vigente)) return vigente!.access_token;
    throw error;
  }
}

/** Relee almacenamiento y refresca en segundo plano si el token está por vencer. */
export async function revalidarSesion(): Promise<void> {
  if (!NUBE_CONFIGURADA) return;
  await hidratarSesion(true);
  const actual = sesion;
  if (!actual) return;
  if (!necesitaRefresco(actual)) return;
  try {
    await renovarSesion();
  } catch {
    // Se conserva la sesión; la UI reintentará cuando vuelva la red.
  }
}
