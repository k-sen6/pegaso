"use client";

import { useSyncExternalStore } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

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
  if (!supabase) throw new Error("Backend no disponible.");
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { nombre: nombre?.trim() || email.split("@")[0] },
    },
  });
  if (error) throw error;

  if (data.session?.user) {
    return { requiereConfirmacion: false };
  }

  // Si el backend no devuelve sesión (p. ej. "Confirm email" activo), pero el
  // usuario ya quedó confirmado, intentamos entrar de inmediato.
  const { data: login, error: errLogin } = await supabase.auth.signInWithPassword(
    { email, password }
  );
  if (!errLogin && login.user) {
    return { requiereConfirmacion: false };
  }

  return { requiereConfirmacion: true };
}

export async function iniciarSesion(email: string, password: string) {
  if (!supabase) throw new Error("Backend no disponible.");
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  return data.session;
}

export async function cerrarSesion() {
  if (!supabase) return;
  await supabase.auth.signOut();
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

function revalidarSesion(): void {
  const sb = supabase;
  if (!sb) return;
  void sb.auth.getSession().then(({ data }) => {
    // Si falla un refresh transitorio, no borrar una sesión que la UI ya tiene.
    if (data.session) actualizarSesion(data.session, false);
  });
}

function iniciarSesionStore(): void {
  if (sesionIniciada) return;
  sesionIniciada = true;

  const sb = supabase;
  if (!sb) {
    actualizarSesion(null, false);
    return;
  }

  // Si el almacenamiento nativo o la red se atascan, la UI no debe quedar
  // cargando para siempre: se libera como sesión nula y luego se corrige
  // cuando llegue el evento real de Supabase.
  const esperaMaxima = globalThis.setTimeout(() => {
    if (estadoSesion.cargando) {
      actualizarSesion(estadoSesion.session, false);
    }
  }, 4000);

  // Un único listener para toda la app. INITIAL_SESSION evita la carrera
  // entre getSession() y los eventos de auth.
  sb.auth.onAuthStateChange((_evento, session) => {
    globalThis.clearTimeout(esperaMaxima);
    actualizarSesion(session, false);
  });

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") revalidarSesion();
    });
  }
  if (typeof window !== "undefined") {
    window.addEventListener("online", revalidarSesion);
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
  if (!supabase) throw new Error("Backend no disponible.");
  const origen =
    typeof window !== "undefined" ? window.location.origin : "";
  const ruta =
    typeof window !== "undefined"
      ? window.location.pathname.replace(/\/$/, "")
      : "";
  const base = ruta.slice(0, ruta.lastIndexOf("/"));
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origen}${base}/recuperar/`,
  });
  if (error) throw error;
}

/** Fija una contraseña nueva (con la sesión de recuperación activa). */
export async function actualizarPassword(password: string): Promise<void> {
  if (!supabase) throw new Error("Backend no disponible.");
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

/** Borra archivos del usuario en Storage y elimina su cuenta. */
export async function eliminarCuenta(): Promise<void> {
  if (!supabase) throw new Error("Backend no disponible.");
  const sb = supabase;
  const {
    data: { user },
  } = await sb.auth.getUser();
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
  await sb.auth.signOut();
}
