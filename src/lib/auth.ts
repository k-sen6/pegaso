"use client";

import { useSyncExternalStore } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, supabaseAuth } from "@/lib/supabase";
import {
  fijarSesion,
  fijarSesionExterna,
  hidratarSesion,
  obtenerAccessToken,
  obtenerSesionActual,
  revalidarSesion as revalidarSesionNube,
  suscribirSesion as suscribirSesionNube,
} from "@/lib/sesion";

export interface PerfilVendedor {
  nombre: string;
  sector: string;
  provincia: string;
  municipio: string;
  descripcion: string;
  /** WhatsApp del vendedor, normalizado a dígitos con +53. */
  telefono: string;
  direccion?: string;
  lat?: number | null;
  lng?: number | null;
  foto_url?: string | null;
}

export interface ResultadoRegistro {
  requiereConfirmacion: boolean;
}

/**
 * Crea una cuenta universal. No crea tienda ni datos de vendedor: cualquier
 * persona puede comprar, guardar favoritos y, si quiere vender, solicitar
 * después el Plan Vendedor desde /vender.
 */
export async function registrar(
  email: string,
  password: string,
  nombre?: string
): Promise<ResultadoRegistro> {
  if (!supabaseAuth) throw new Error("Backend no disponible.");
  const { data, error } = await supabaseAuth.auth.signUp({
    email,
    password,
    options: {
      data: { nombre: nombre?.trim() || email.split("@")[0] },
    },
  });
  if (error) throw error;

  if (data.session?.user) {
    fijarSesion(data.session, { persistir: true });
    return { requiereConfirmacion: false };
  }

  // Si el backend no devuelve sesión (p. ej. "Confirm email" activo), pero el
  // usuario ya quedó confirmado, intentamos entrar de inmediato.
  const { data: login, error: errLogin } =
    await supabaseAuth.auth.signInWithPassword({ email, password });
  if (!errLogin && login.user) {
    if (login.session) fijarSesion(login.session, { persistir: true });
    return { requiereConfirmacion: false };
  }

  return { requiereConfirmacion: true };
}

export async function iniciarSesion(email: string, password: string) {
  if (!supabaseAuth) throw new Error("Backend no disponible.");
  const { data, error } = await supabaseAuth.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  if (data.session) fijarSesion(data.session, { persistir: true });
  return data.session;
}

export async function cerrarSesion() {
  if (!supabaseAuth) return;
  try {
    await supabaseAuth.auth.signOut();
  } catch {
    // Aunque falle la red, la sesión local debe quedar cerrada.
  } finally {
    fijarSesion(null, { persistir: true });
  }
}

interface EstadoSesion {
  session: Session | null;
  cargando: boolean;
}

const ESTADO_INICIAL: EstadoSesion = { session: null, cargando: true };

let estadoSesion: EstadoSesion = ESTADO_INICIAL;
let sesionIniciada = false;
const oyentesSesion = new Set<() => void>();

function actualizarSesion(session: Session | null, cargando = false): void {
  if (estadoSesion.session === session && estadoSesion.cargando === cargando) {
    return;
  }
  estadoSesion = { session, cargando };
  oyentesSesion.forEach((oyente) => oyente());
}

function iniciarSesionStore(): void {
  if (sesionIniciada) return;
  sesionIniciada = true;

  const sb = supabaseAuth;
  if (!sb) {
    actualizarSesion(null, false);
    return;
  }

  let esperaResuelta = false;
  const esperaMaxima = globalThis.setTimeout(() => {
    if (!esperaResuelta) {
      esperaResuelta = true;
      actualizarSesion(obtenerSesionActual(), false);
    }
  }, 5000);

  function terminarEspera(): void {
    if (esperaResuelta) return;
    esperaResuelta = true;
    globalThis.clearTimeout(esperaMaxima);
  }

  // El gestor de sesión avisa tanto de la hidratación como de los refrescos.
  suscribirSesionNube((sesionActual) => {
    terminarEspera();
    actualizarSesion(sesionActual, false);
  });

  void hidratarSesion()
    .then((sesionActual) => {
      terminarEspera();
      actualizarSesion(sesionActual, false);
    })
    .catch(() => {
      terminarEspera();
      actualizarSesion(obtenerSesionActual(), false);
    });

  // Eventos de login, logout, recuperación y INITIAL_SESSION de supabase-auth.
  sb.auth.onAuthStateChange((evento, sesionAuth) => {
    fijarSesionExterna(sesionAuth, evento);
    terminarEspera();
    actualizarSesion(obtenerSesionActual(), false);
  });

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        void revalidarSesionNube();
      }
    });
  }
  if (typeof window !== "undefined") {
    window.addEventListener("online", () => {
      void revalidarSesionNube();
    });
  }
}

function suscribirSesion(oyente: () => void): () => void {
  oyentesSesion.add(oyente);
  if (!sesionIniciada) iniciarSesionStore();
  return () => {
    oyentesSesion.delete(oyente);
  };
}

function obtenerSesion(): EstadoSesion {
  return estadoSesion;
}

export function useSesion(): EstadoSesion {
  return useSyncExternalStore(
    suscribirSesion,
    obtenerSesion,
    () => ESTADO_INICIAL
  );
}


/** Actualiza los datos públicos del perfil de la tienda. */
export async function actualizarPerfilVendedor(
  userId: string,
  datos: Partial<PerfilVendedor>
): Promise<void> {
  if (!supabase) throw new Error("Backend no disponible.");
  const { error } = await supabase
    .from("vendedores")
    .update({
      ...(datos.nombre !== undefined ? { nombre: datos.nombre } : {}),
      ...(datos.sector !== undefined ? { sector: datos.sector } : {}),
      ...(datos.provincia !== undefined ? { provincia: datos.provincia } : {}),
      ...(datos.municipio !== undefined ? { municipio: datos.municipio } : {}),
      ...(datos.descripcion !== undefined
        ? { descripcion: datos.descripcion }
        : {}),
      ...(datos.telefono !== undefined
        ? { telefono: datos.telefono || null }
        : {}),
      ...(datos.direccion !== undefined
        ? { direccion: datos.direccion || null }
        : {}),
      ...(datos.lat !== undefined ? { lat: datos.lat } : {}),
      ...(datos.lng !== undefined ? { lng: datos.lng } : {}),
      ...(datos.foto_url !== undefined
        ? { foto_url: datos.foto_url || null }
        : {}),
    })
    .eq("id", userId);
  if (error) throw error;
}

/** Envía el correo de recuperación de contraseña. */
export async function enviarRecuperacion(email: string): Promise<void> {
  if (!supabaseAuth) throw new Error("Backend no disponible.");
  const origen =
    typeof window !== "undefined" ? window.location.origin : "";
  const ruta =
    typeof window !== "undefined"
      ? window.location.pathname.replace(/\/$/, "")
      : "";
  const base = ruta.slice(0, ruta.lastIndexOf("/"));
  const { error } = await supabaseAuth.auth.resetPasswordForEmail(email, {
    redirectTo: `${origen}${base}/recuperar/`,
  });
  if (error) throw error;
}

/** Fija una contraseña nueva (con la sesión de recuperación activa). */
export async function actualizarPassword(password: string): Promise<void> {
  if (!supabaseAuth) throw new Error("Backend no disponible.");
  const { error } = await supabaseAuth.auth.updateUser({ password });
  if (error) throw error;
}

/** Borra archivos del usuario en Storage y elimina su cuenta. */
export async function eliminarCuenta(): Promise<void> {
  if (!supabase || !supabaseAuth) throw new Error("Backend no disponible.");
  const sb = supabase;
  const token = await obtenerAccessToken();
  if (!token) throw new Error("No hay sesión activa.");
  const {
    data: { user },
  } = await supabaseAuth.auth.getUser(token);
  if (!user) throw new Error("No hay sesión activa.");

  const listar = async (
    bucket: "fotos" | "comprobantes",
    prefix: string
  ): Promise<string[]> => {
    const rutas: string[] = [];
    let offset = 0;
    while (true) {
      const { data, error } = await sb.storage
        .from(bucket)
        .list(prefix, { limit: 100, offset });
      if (error || !data?.length) break;
      for (const item of data) {
        const ruta = prefix ? `${prefix}/${item.name}` : item.name;
        if (item.id) rutas.push(ruta);
        else rutas.push(...(await listar(bucket, ruta)));
      }
      if (data.length < 100) break;
      offset += data.length;
    }
    return rutas;
  };

  for (const bucket of ["fotos", "comprobantes"] as const) {
    try {
      const rutas = await listar(bucket, user.id);
      for (let i = 0; i < rutas.length; i += 100) {
        await sb.storage.from(bucket).remove(rutas.slice(i, i + 100));
      }
    } catch {
      // si falla el storage, la cuenta igual se elimina
    }
  }

  const { error } = await sb.rpc("eliminar_mi_cuenta");
  if (error) throw error;
  try {
    await supabaseAuth.auth.signOut();
  } catch {
    // La cuenta ya fue eliminada; cerramos la sesión local igualmente.
  } finally {
    fijarSesion(null, { persistir: true });
  }
}
