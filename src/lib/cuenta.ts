"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { useSesion } from "@/lib/auth";

export const PRECIO_PLAN_CUP = 1500;
export const DIAS_PLAN = 30;
export const CORREO_PAGOS = "solicitudes.pegaso@gmail.com";

export interface PerfilCuenta {
  id: string;
  nombre: string;
  telefono: string | null;
  created_at: string;
  updated_at: string;
}

export interface Tienda {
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
}

export interface PagoPlan {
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
}

export interface Suscripcion {
  id: string;
  vendedor_id: string;
  pago_id: string | null;
  estado: "activo" | "vencido" | "cancelado";
  inicio_en: string;
  vence_en: string;
  creado_en: string;
}

export interface DatosTiendaSolicitud {
  nombre: string;
  sector: string;
  provincia: string;
  municipio: string;
  descripcion: string;
  telefono: string;
  direccion: string;
  lat: number | null;
  lng: number | null;
}

export interface EstadoCuenta {
  session: Session | null;
  cargando: boolean;
  perfil: PerfilCuenta | null;
  tienda: Tienda | null;
  planActivo: boolean;
  suscripcion: Suscripcion | null;
  venceEn: string | null;
  diasRestantes: number | null;
  ultimoPago: PagoPlan | null;
  esAdmin: boolean;
  recargar: () => Promise<void>;
}

function slugify(texto: string): string {
  const base = texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "tienda";
}

export function slugTienda(nombre: string, userId: string): string {
  return `${slugify(nombre)}-${userId.slice(0, 8)}`;
}

export function diasRestantesDe(venceEn: string | null): number | null {
  if (!venceEn) return null;
  const ms = new Date(venceEn).getTime() - Date.now();
  if (!Number.isFinite(ms)) return null;
  return Math.max(0, Math.ceil(ms / 86_400_000));
}

export function fechaCorta(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

interface CacheCuenta {
  perfil: PerfilCuenta | null;
  tienda: Tienda | null;
  suscripcion: Suscripcion | null;
  ultimoPago: PagoPlan | null;
  esAdmin: boolean;
  ts: number;
}

const CACHE_CUENTA_PREFIX = "pegaso:cuenta:";

function leerCacheCuenta(userId: string): CacheCuenta | null {
  try {
    const bruto = window.localStorage.getItem(`${CACHE_CUENTA_PREFIX}${userId}`);
    if (!bruto) return null;
    const dato = JSON.parse(bruto) as CacheCuenta;
    if (!dato || typeof dato.ts !== "number") return null;
    return dato;
  } catch {
    return null;
  }
}

function guardarCacheCuenta(userId: string, dato: Omit<CacheCuenta, "ts">): void {
  try {
    window.localStorage.setItem(
      `${CACHE_CUENTA_PREFIX}${userId}`,
      JSON.stringify({ ...dato, ts: Date.now() })
    );
  } catch {
    // La caché es solo para pintar rápido; si no cabe, seguimos sin ella.
  }
}

type ResultadoConsulta<T> = PromiseSettledResult<{
  data: T | null;
  error: unknown;
}>;

function valorConsulta<T>(
  resultado: ResultadoConsulta<T>,
  anterior: T | null
): T | null {
  if (resultado.status !== "fulfilled" || resultado.value.error) return anterior;
  return resultado.value.data ?? null;
}

function conTiempo<T>(promesa: PromiseLike<T>, ms = 10000): Promise<T> {
  return new Promise((resolve, reject) => {
    const id = globalThis.setTimeout(
      () => reject(new Error("Consulta de cuenta agotada.")),
      ms
    );
    Promise.resolve(promesa).then(
      (valor) => {
        globalThis.clearTimeout(id);
        resolve(valor);
      },
      (error) => {
        globalThis.clearTimeout(id);
        reject(error);
      }
    );
  });
}

export function useEstadoCuenta(): EstadoCuenta {
  const { session, cargando: cargandoSesion } = useSesion();
  const [cargando, setCargando] = useState(true);
  const [perfil, setPerfil] = useState<PerfilCuenta | null>(null);
  const [tienda, setTienda] = useState<Tienda | null>(null);
  const [suscripcion, setSuscripcion] = useState<Suscripcion | null>(null);
  const [ultimoPago, setUltimoPago] = useState<PagoPlan | null>(null);
  const [esAdmin, setEsAdmin] = useState(false);
  const peticion = useRef(0);
  const datosRef = useRef<Omit<CacheCuenta, "ts">>({
    perfil: null,
    tienda: null,
    suscripcion: null,
    ultimoPago: null,
    esAdmin: false,
  });
  const userId = session?.user?.id ?? null;

  const recargar = useCallback(async () => {
    const actual = ++peticion.current;
    const sb = supabase;
    if (!sb || !userId) {
      const vacio = {
        perfil: null,
        tienda: null,
        suscripcion: null,
        ultimoPago: null,
        esAdmin: false,
      };
      datosRef.current = vacio;
      setPerfil(null);
      setTienda(null);
      setSuscripcion(null);
      setUltimoPago(null);
      setEsAdmin(false);
      setCargando(false);
      return;
    }

    const cache = leerCacheCuenta(userId);
    if (cache) {
      datosRef.current = {
        perfil: cache.perfil,
        tienda: cache.tienda,
        suscripcion: cache.suscripcion,
        ultimoPago: cache.ultimoPago,
        esAdmin: cache.esAdmin,
      };
      setPerfil(cache.perfil);
      setTienda(cache.tienda);
      setSuscripcion(cache.suscripcion);
      setUltimoPago(cache.ultimoPago);
      setEsAdmin(cache.esAdmin);
      setCargando(false);
    } else {
      setCargando(true);
    }

    const ahora = new Date().toISOString();
    const resultados = await Promise.allSettled([
      conTiempo(sb.from("perfiles").select("*").eq("id", userId).maybeSingle()),
      conTiempo(sb.from("vendedores").select("*").eq("id", userId).maybeSingle()),
      conTiempo(
        sb
          .from("pagos")
          .select("*")
          .eq("vendedor_id", userId)
          .order("creado_en", { ascending: false })
          .limit(1)
          .maybeSingle()
      ),
      conTiempo(
        sb
          .from("suscripciones")
          .select("*")
          .eq("vendedor_id", userId)
          .eq("estado", "activo")
          .gt("vence_en", ahora)
          .order("vence_en", { ascending: false })
          .limit(1)
          .maybeSingle()
      ),
      conTiempo(sb.rpc("es_admin", { uid: userId })),
    ]);

    if (actual !== peticion.current) return;

    const [perfilRes, tiendaRes, pagoRes, suscripcionRes, adminRes] =
      resultados;
    const anterior = datosRef.current;
    const nuevoPerfil = valorConsulta<PerfilCuenta>(
      perfilRes as ResultadoConsulta<PerfilCuenta>,
      anterior.perfil
    );
    const nuevaTienda = valorConsulta<Tienda>(
      tiendaRes as ResultadoConsulta<Tienda>,
      anterior.tienda
    );
    const nuevoPago = valorConsulta<PagoPlan>(
      pagoRes as ResultadoConsulta<PagoPlan>,
      anterior.ultimoPago
    );
    const nuevaSuscripcion = valorConsulta<Suscripcion>(
      suscripcionRes as ResultadoConsulta<Suscripcion>,
      anterior.suscripcion
    );
    const nuevoAdmin =
      adminRes.status === "fulfilled" && !adminRes.value.error
        ? Boolean(adminRes.value.data)
        : anterior.esAdmin;

    const nuevoEstado = {
      perfil: nuevoPerfil,
      tienda: nuevaTienda,
      suscripcion: nuevaSuscripcion,
      ultimoPago: nuevoPago,
      esAdmin: nuevoAdmin,
    };
    datosRef.current = nuevoEstado;
    setPerfil(nuevoPerfil);
    setTienda(nuevaTienda);
    setUltimoPago(nuevoPago);
    setSuscripcion(nuevaSuscripcion);
    setEsAdmin(nuevoAdmin);
    guardarCacheCuenta(userId, nuevoEstado);
    setCargando(false);
  }, [userId]);

  useEffect(() => {
    if (cargandoSesion) return;
    void recargar();
  }, [cargandoSesion, recargar]);

  return {
    session,
    cargando: cargandoSesion || cargando,
    perfil,
    tienda,
    planActivo: Boolean(suscripcion),
    suscripcion,
    venceEn: suscripcion?.vence_en ?? null,
    diasRestantes: diasRestantesDe(suscripcion?.vence_en ?? null),
    ultimoPago,
    esAdmin,
    recargar,
  };
}

export async function actualizarPerfilCuenta(
  userId: string,
  datos: { nombre?: string; telefono?: string | null }
): Promise<void> {
  if (!supabase) throw new Error("Backend no disponible.");
  const { error } = await supabase.from("perfiles").upsert({
    id: userId,
    nombre: datos.nombre?.trim() ?? "",
    telefono: datos.telefono?.trim() || null,
  });
  if (error) throw error;
}

export async function guardarTiendaSolicitud(
  userId: string,
  datos: DatosTiendaSolicitud
): Promise<void> {
  if (!supabase) throw new Error("Backend no disponible.");
  const sb = supabase;
  const { data: existente, error: errLectura } = await sb
    .from("vendedores")
    .select("id")
    .eq("id", userId)
    .maybeSingle();
  if (errLectura) throw errLectura;

  const base = {
    nombre: datos.nombre.trim(),
    sector: datos.sector,
    provincia: datos.provincia,
    municipio: datos.municipio.trim(),
    descripcion: datos.descripcion.trim(),
    telefono: datos.telefono.trim() || null,
    direccion: datos.direccion.trim() || null,
    lat: datos.lat,
    lng: datos.lng,
  };

  if (existente) {
    const { error } = await sb
      .from("vendedores")
      .update(base)
      .eq("id", userId);
    if (error) throw error;
    return;
  }

  const { error } = await sb.from("vendedores").insert({
    id: userId,
    slug: slugTienda(base.nombre, userId),
    ...base,
  });
  if (error) throw error;
}

export async function crearPagoPlan(
  userId: string,
  datos: { referencia?: string; comprobante_url?: string | null }
): Promise<void> {
  if (!supabase) throw new Error("Backend no disponible.");
  const { error } = await supabase.from("pagos").insert({
    vendedor_id: userId,
    monto_cup: PRECIO_PLAN_CUP,
    metodo: "transferencia",
    referencia: datos.referencia?.trim() || null,
    comprobante_url: datos.comprobante_url || null,
    estado: "pendiente",
  });
  if (error) throw error;
}
