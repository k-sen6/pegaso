"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabasePublico as supabase } from "@/lib/supabase";
import { borrarCachePorPrefijo, guardarCache, leerCache } from "@/lib/db-local";
import { rutaLocal } from "@/lib/base";
import { esMoneda, precioProducto, type MonedaProducto } from "@/lib/precio";
import { MUNICIPIOS_LA_HABANA } from "@/lib/perfil-opciones";

export interface Cooperativa {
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
  productosCount?: number;
}

export type Sector = string;
export type EstadoVerificacion = string;
export type CondicionProducto = "nuevo" | "usado" | "reacondicionado";
export type OrdenCatalogo = "relevancia" | "precio-asc" | "precio-desc" | "nombre";

export interface Producto {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  moneda: MonedaProducto;
  precio_cup: number;
  precio_usd: number | null;
  sector: string;
  hue: number;
  vendedor_id: string;
  created_at: string;
  precio_anterior_cup?: number | null;
  precio_anterior_usd?: number | null;
  condicion?: CondicionProducto | null;
  valoracion_promedio?: number | null;
  valoraciones_count?: number;
  envio_disponible?: boolean;
  garantia_dias?: number | null;
  etiquetas?: string[];
}

export interface FotoProducto {
  thumb: string;
  card: string;
  full: string;
}

export interface CatalogoSnapshot {
  ts: number;
  productos: Producto[];
  vendedores: Cooperativa[];
  fotos: Record<string, FotoProducto>;
}

export interface FiltrosCatalogo {
  q?: string;
  sector?: string;
  provincia?: string;
  municipio?: string;
  moneda?: MonedaProducto | "";
  precioMin?: number | null;
  precioMax?: number | null;
  orden?: OrdenCatalogo;
  vendedorId?: string;
}

export interface PaginaCatalogo {
  productos: Producto[];
  cooperativas: Map<string, Cooperativa>;
  fotosPorProducto: Map<string, FotoProducto>;
  total: number;
}

export interface DetalleProducto {
  producto: Producto;
  cooperativa: Cooperativa;
  foto: FotoProducto | null;
}

export const LIMITE_CATALOGO = 24;

const CLAVE_DESCARGA = "snapshot:offline";
const MAX_DESCARGA = 5000;

const CAMPOS =
  "id,slug,nombre,descripcion,moneda,precio_cup,precio_usd,sector,hue,vendedor_id,created_at,updated_at," +
  "precio_anterior_cup,precio_anterior_usd,condicion,valoracion_promedio,valoraciones_count,envio_disponible,garantia_dias,etiquetas," +
  "vendedor_slug,vendedor_nombre,vendedor_sector,provincia,municipio,vendedor_descripcion,verificacion," +
  "vendedor_foto_url,telefono,direccion,lat,lng,vendedor_created_at,foto_thumb,foto_card,foto_full";

type FilaCatalogo = {
  id: string;
  slug: string;
  nombre: string;
  descripcion: string;
  moneda: string | null;
  precio_cup: number;
  precio_usd: number | null;
  sector: string;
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
  etiquetas: string[] | null;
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
};

type FilaVendedor = {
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
  productos_count: number;
};

const memoriaProductos = new Map<string, DetalleProducto>();
const memoriaCoops = new Map<string, Cooperativa>();
const cachePaginas = new Map<string, PaginaCatalogo>();
const cacheVendedor = new Map<string, { cooperativa: Cooperativa; pagina: PaginaCatalogo }>();
let ultimaPagina: { clave: string; pagina: PaginaCatalogo } | null = null;
let promesaSemilla: Promise<CatalogoSnapshot | null> | null = null;

function paginaVacia(): PaginaCatalogo {
  return {
    productos: [],
    cooperativas: new Map(),
    fotosPorProducto: new Map(),
    total: 0,
  };
}

export function normalizarBusqueda(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

export function claveFiltros(filtros: FiltrosCatalogo): string {
  return JSON.stringify({
    q: normalizarBusqueda(filtros.q ?? ""),
    sector: filtros.sector && filtros.sector !== "todos" ? filtros.sector : "",
    provincia:
      filtros.provincia && filtros.provincia !== "todas" ? filtros.provincia : "",
    municipio: filtros.municipio?.trim() ?? "",
    moneda: esMoneda(filtros.moneda) ? filtros.moneda : "",
    precioMin: filtros.precioMin ?? null,
    precioMax: filtros.precioMax ?? null,
    orden: filtros.orden ?? "relevancia",
    vendedorId: filtros.vendedorId ?? "",
  });
}

function clavePagina(clave: string, offset: number): string {
  return `cat:v3:${clave}:${offset}`;
}

function fotoDesdeFila(fila: FilaCatalogo): FotoProducto | null {
  const full = fila.foto_full ?? fila.foto_card ?? fila.foto_thumb ?? null;
  if (!full) return null;
  return {
    thumb: fila.foto_thumb ?? full,
    card: fila.foto_card ?? full,
    full,
  };
}

function guardarDetalle(detalle: DetalleProducto): void {
  memoriaProductos.set(`id:${detalle.producto.id}`, detalle);
  memoriaProductos.set(`slug:${detalle.producto.slug}`, detalle);
  memoriaCoops.set(`id:${detalle.cooperativa.id}`, detalle.cooperativa);
  memoriaCoops.set(`slug:${detalle.cooperativa.slug}`, detalle.cooperativa);
}

function mapFilas(filas: FilaCatalogo[]): PaginaCatalogo {
  const productos: Producto[] = [];
  const cooperativas = new Map<string, Cooperativa>();
  const fotosPorProducto = new Map<string, FotoProducto>();

  for (const fila of filas) {
    const producto: Producto = {
      id: fila.id,
      slug: fila.slug,
      nombre: fila.nombre,
      descripcion: fila.descripcion,
      moneda: fila.moneda === "USD" ? "USD" : "CUP",
      precio_cup: fila.precio_cup,
      precio_usd: fila.precio_usd ?? null,
      sector: fila.sector,
      hue: fila.hue ?? 225,
      vendedor_id: fila.vendedor_id,
      created_at: fila.created_at,
      precio_anterior_cup: fila.precio_anterior_cup ?? null,
      precio_anterior_usd: fila.precio_anterior_usd ?? null,
      condicion: (fila.condicion as CondicionProducto | null) ?? null,
      valoracion_promedio:
        fila.valoracion_promedio != null
          ? Number(fila.valoracion_promedio)
          : null,
      valoraciones_count: Number(fila.valoraciones_count ?? 0),
      envio_disponible: fila.envio_disponible ?? false,
      garantia_dias: fila.garantia_dias ?? null,
      etiquetas: fila.etiquetas ?? [],
    };

    const cooperativa: Cooperativa = {
      id: fila.vendedor_id,
      slug: fila.vendedor_slug,
      nombre: fila.vendedor_nombre,
      sector: fila.vendedor_sector,
      provincia: fila.provincia,
      municipio: fila.municipio,
      descripcion: fila.vendedor_descripcion,
      verificacion: fila.verificacion,
      foto_url: fila.vendedor_foto_url ?? null,
      telefono: fila.telefono ?? null,
      direccion: fila.direccion ?? null,
      lat: fila.lat ?? null,
      lng: fila.lng ?? null,
      created_at: fila.vendedor_created_at,
    };

    const foto = fotoDesdeFila(fila);
    productos.push(producto);
    cooperativas.set(cooperativa.id, cooperativa);
    if (foto) fotosPorProducto.set(producto.id, foto);
    guardarDetalle({ producto, cooperativa, foto });
  }

  return { productos, cooperativas, fotosPorProducto, total: productos.length };
}

function mapVendedor(fila: FilaVendedor): Cooperativa {
  const cooperativa: Cooperativa = {
    id: fila.id,
    slug: fila.slug,
    nombre: fila.nombre,
    sector: fila.sector,
    provincia: fila.provincia,
    municipio: fila.municipio,
    descripcion: fila.descripcion,
    verificacion: fila.verificacion,
    foto_url: fila.foto_url ?? null,
    telefono: fila.telefono ?? null,
    direccion: fila.direccion ?? null,
    lat: fila.lat ?? null,
    lng: fila.lng ?? null,
    created_at: fila.created_at,
    productosCount: Number(fila.productos_count ?? 0),
  };
  memoriaCoops.set(`id:${cooperativa.id}`, cooperativa);
  memoriaCoops.set(`slug:${cooperativa.slug}`, cooperativa);
  return cooperativa;
}

function ordenarProductos(
  productos: Producto[],
  orden: OrdenCatalogo
): Producto[] {
  const precio = (p: Producto) => precioProducto(p).valor;
  return [...productos].sort((a, b) => {
    switch (orden) {
      case "precio-asc":
        return precio(a) - precio(b);
      case "precio-desc":
        return precio(b) - precio(a);
      case "nombre":
        return a.nombre.localeCompare(b.nombre, "es");
      default:
        return b.created_at.localeCompare(a.created_at);
    }
  });
}

function paginaDesdeSnapshot(
  snap: CatalogoSnapshot,
  filtros: FiltrosCatalogo,
  offset: number,
  limite: number
): PaginaCatalogo {
  const cooperativas = new Map(snap.vendedores.map((v) => [v.id, v]));
  const texto = normalizarBusqueda(filtros.q ?? "");

  const filtrados = snap.productos.filter((producto) => {
    const coop = cooperativas.get(producto.vendedor_id);
    if (!coop || coop.verificacion === "rechazado") return false;
    if (filtros.vendedorId && producto.vendedor_id !== filtros.vendedorId) return false;
    if (filtros.sector && filtros.sector !== "todos" && producto.sector !== filtros.sector)
      return false;
    if (
      filtros.provincia &&
      filtros.provincia !== "todas" &&
      coop.provincia !== filtros.provincia
    )
      return false;
    if (filtros.municipio && coop.municipio !== filtros.municipio) return false;
    const moneda = esMoneda(filtros.moneda) ? filtros.moneda : null;
    const monedaProducto = producto.moneda === "USD" ? "USD" : "CUP";
    if (moneda && monedaProducto !== moneda) return false;
    const valor = precioProducto(producto).valor;
    if (filtros.precioMin != null && valor < filtros.precioMin) return false;
    if (filtros.precioMax != null && valor > filtros.precioMax) return false;
    if (
      texto &&
      !normalizarBusqueda(`${producto.nombre} ${producto.descripcion}`).includes(texto)
    )
      return false;
    return true;
  });

  const ordenados = ordenarProductos(filtrados, filtros.orden ?? "relevancia");
  const pagina = ordenados.slice(offset, offset + limite);
  const fotos = new Map<string, FotoProducto>();
  const coops = new Map<string, Cooperativa>();
  for (const producto of pagina) {
    const coop = cooperativas.get(producto.vendedor_id);
    if (coop) coops.set(coop.id, coop);
    const foto = snap.fotos[producto.id];
    if (foto) fotos.set(producto.id, foto);
    if (coop) guardarDetalle({ producto, cooperativa: coop, foto: foto ?? null });
  }

  return {
    productos: pagina,
    cooperativas: coops,
    fotosPorProducto: fotos,
    total: ordenados.length,
  };
}

function fusionarPaginas(actual: PaginaCatalogo, siguiente: PaginaCatalogo): PaginaCatalogo {
  const vistos = new Set(actual.productos.map((p) => p.id));
  const productos = [...actual.productos];
  for (const producto of siguiente.productos) {
    if (!vistos.has(producto.id)) {
      productos.push(producto);
      vistos.add(producto.id);
    }
  }
  const cooperativas = new Map(actual.cooperativas);
  siguiente.cooperativas.forEach((valor, clave) => cooperativas.set(clave, valor));
  const fotosPorProducto = new Map(actual.fotosPorProducto);
  siguiente.fotosPorProducto.forEach((valor, clave) => fotosPorProducto.set(clave, valor));
  return {
    productos,
    cooperativas,
    fotosPorProducto,
    total: Math.max(actual.total, siguiente.total),
  };
}

function cliente() {
  if (!supabase) throw new Error("Backend no configurado.");
  return supabase;
}

export async function traerPagina(
  filtros: FiltrosCatalogo,
  offset = 0,
  limite = LIMITE_CATALOGO,
  signal?: AbortSignal
): Promise<PaginaCatalogo> {
  const sb = cliente();
  let consulta = sb
    .from("catalogo_productos")
    .select(CAMPOS, { count: "exact" });

  if (filtros.vendedorId) consulta = consulta.eq("vendedor_id", filtros.vendedorId);
  if (filtros.sector && filtros.sector !== "todos")
    consulta = consulta.eq("sector", filtros.sector);
  if (filtros.provincia && filtros.provincia !== "todas")
    consulta = consulta.eq("provincia", filtros.provincia);
  if (filtros.municipio) consulta = consulta.eq("municipio", filtros.municipio);
  const moneda = esMoneda(filtros.moneda) ? filtros.moneda : null;
  const campoPrecio = moneda === "USD" ? "precio_usd" : moneda === "CUP" ? "precio_cup" : null;
  if (moneda) consulta = consulta.eq("moneda", moneda);
  if (campoPrecio && filtros.precioMin != null)
    consulta = consulta.gte(campoPrecio, filtros.precioMin);
  if (campoPrecio && filtros.precioMax != null)
    consulta = consulta.lte(campoPrecio, filtros.precioMax);

  const texto = normalizarBusqueda(filtros.q ?? "");
  if (texto) consulta = consulta.ilike("busqueda", `%${texto}%`);

  const orden = filtros.orden ?? "relevancia";
  switch (orden) {
    case "precio-asc":
      consulta = campoPrecio
        ? consulta.order(campoPrecio, { ascending: true }).order("id", { ascending: true })
        : consulta
            .order("created_at", { ascending: false })
            .order("id", { ascending: true });
      break;
    case "precio-desc":
      consulta = campoPrecio
        ? consulta.order(campoPrecio, { ascending: false }).order("id", { ascending: true })
        : consulta
            .order("created_at", { ascending: false })
            .order("id", { ascending: true });
      break;
    case "nombre":
      consulta = consulta
        .order("nombre", { ascending: true })
        .order("id", { ascending: true });
      break;
    default:
      consulta = consulta
        .order("created_at", { ascending: false })
        .order("id", { ascending: true });
  }

  if (signal) consulta = consulta.abortSignal(signal);
  consulta = consulta.range(offset, offset + limite - 1);

  const { data, error, count } = await consulta;
  if (error) throw error;

  const pagina = mapFilas((data ?? []) as unknown as FilaCatalogo[]);
  pagina.total = count ?? pagina.productos.length;
  return pagina;
}

export async function traerProducto(slug: string): Promise<DetalleProducto | null> {
  const sb = cliente();
  const { data, error } = await sb
    .from("catalogo_productos")
    .select(CAMPOS)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const pagina = mapFilas([data as unknown as FilaCatalogo]);
  const producto = pagina.productos[0];
  if (!producto) return null;
  return {
    producto,
    cooperativa: pagina.cooperativas.get(producto.vendedor_id)!,
    foto: pagina.fotosPorProducto.get(producto.id) ?? null,
  };
}

function mezclar<T>(items: T[]): T[] {
  const copia = [...items];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

async function traerFilasRango(
  inicio: number,
  fin: number
): Promise<FilaCatalogo[]> {
  const sb = cliente();
  const { data, error } = await sb
    .from("catalogo_productos")
    .select(CAMPOS)
    .order("id", { ascending: true })
    .range(inicio, fin);
  if (error) throw error;
  return (data ?? []) as unknown as FilaCatalogo[];
}

async function contarProductos(): Promise<number> {
  const sb = cliente();
  const { count, error } = await sb
    .from("catalogo_productos")
    .select("*", { count: "exact", head: true });
  if (error) throw error;
  return count ?? 0;
}

/**
 * Selección aleatoria para la portada. Usa ventanas por offset para no
 * descargar todo el catálogo y evita repetir los productos ya visibles.
 */
export async function traerInicio(
  limite = 9,
  totalConocido?: number,
  excluir: string[] = []
): Promise<PaginaCatalogo> {
  const total = totalConocido ?? (await contarProductos());
  if (total <= 0) return paginaVacia();

  const excluidos = new Set(excluir);
  const cantidad = Math.max(1, Math.min(limite, total));
  let filas: FilaCatalogo[] = [];

  if (total <= cantidad * 3) {
    filas = await traerFilasRango(0, total - 1);
  } else {
    const ventana = Math.max(6, Math.ceil(cantidad / 2));
    const vistos = new Set<string>();

    for (let intento = 0; intento < 2; intento++) {
      const consultas = Array.from({ length: 3 }, (_, i) => {
        const desde = Math.floor((total * i) / 3);
        const hasta = Math.floor((total * (i + 1)) / 3);
        const maxInicio = Math.max(desde, hasta - ventana);
        const inicio = desde + Math.floor(Math.random() * (maxInicio - desde + 1));
        return traerFilasRango(
          inicio,
          Math.min(total - 1, inicio + ventana - 1)
        );
      });

      for (const lote of await Promise.all(consultas)) {
        for (const fila of lote) {
          if (vistos.has(fila.id)) continue;
          vistos.add(fila.id);
          filas.push(fila);
        }
      }

      const disponibles = filas.filter((fila) => !excluidos.has(fila.id));
      if (disponibles.length >= cantidad) break;
    }
  }

  const barajadas = mezclar(filas);
  const nuevas = barajadas.filter((fila) => !excluidos.has(fila.id));
  const elegidas = nuevas.slice(0, cantidad);
  if (elegidas.length < cantidad) {
    const yaElegidos = new Set(elegidas.map((fila) => fila.id));
    for (const fila of barajadas) {
      if (elegidas.length >= cantidad) break;
      if (yaElegidos.has(fila.id)) continue;
      yaElegidos.add(fila.id);
      elegidas.push(fila);
    }
  }

  if (elegidas.length === 0) return paginaVacia();

  const pagina = mapFilas(elegidas);
  pagina.total = total;
  return pagina;
}

function paginaAleatoriaDesdeSnapshot(
  snap: CatalogoSnapshot,
  limite: number
): PaginaCatalogo {
  const cooperativas = new Map(snap.vendedores.map((v) => [v.id, v]));
  const productos = mezclar(
    snap.productos.filter((producto) => {
      const coop = cooperativas.get(producto.vendedor_id);
      return Boolean(coop && coop.verificacion !== "rechazado");
    })
  ).slice(0, Math.max(0, limite));
  const coops = new Map<string, Cooperativa>();
  const fotos = new Map<string, FotoProducto>();

  for (const producto of productos) {
    const coop = cooperativas.get(producto.vendedor_id);
    if (!coop) continue;
    coops.set(coop.id, coop);
    const foto = snap.fotos[producto.id];
    if (foto) fotos.set(producto.id, foto);
    guardarDetalle({ producto, cooperativa: coop, foto: foto ?? null });
  }

  return {
    productos,
    cooperativas: coops,
    fotosPorProducto: fotos,
    total: snap.productos.length,
  };
}

export async function traerVendedor(
  slug: string
): Promise<{ cooperativa: Cooperativa; pagina: PaginaCatalogo } | null> {
  const sb = cliente();
  const { data, error } = await sb
    .from("catalogo_vendedores")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const cooperativa = mapVendedor(data as unknown as FilaVendedor);
  const pagina = await traerPagina(
    { vendedorId: cooperativa.id, orden: "relevancia" },
    0,
    50
  );
  return { cooperativa, pagina };
}

export async function traerPorIds(ids: string[]): Promise<PaginaCatalogo> {
  if (ids.length === 0) return paginaVacia();
  const sb = cliente();
  const { data, error } = await sb
    .from("catalogo_productos")
    .select(CAMPOS)
    .in("id", ids);
  if (error) throw error;
  const pagina = mapFilas((data ?? []) as unknown as FilaCatalogo[]);
  const orden = new Map(ids.map((id, i) => [id, i]));
  pagina.productos.sort(
    (a, b) => (orden.get(a.id) ?? 0) - (orden.get(b.id) ?? 0)
  );
  pagina.total = pagina.productos.length;
  return pagina;
}

export async function traerProvincias(): Promise<string[]> {
  const sb = cliente();
  const { data, error } = await sb
    .from("catalogo_provincias")
    .select("provincia,productos")
    .order("provincia", { ascending: true });
  if (error) throw error;
  return (data ?? [])
    .map((fila) => fila.provincia)
    .filter((provincia): provincia is string => Boolean(provincia));
}

function municipiosBase(provincia: string): string[] {
  return provincia === "La Habana" ? [...MUNICIPIOS_LA_HABANA] : [];
}

function ordenarMunicipios(municipios: Iterable<string>): string[] {
  return Array.from(new Set(municipios))
    .filter((municipio) => Boolean(municipio))
    .sort((a, b) => a.localeCompare(b, "es"));
}

export async function traerMunicipios(provincia: string): Promise<string[]> {
  const sb = cliente();
  const { data, error } = await sb
    .from("catalogo_vendedores")
    .select("municipio")
    .eq("provincia", provincia);
  if (error) throw error;
  const dinamicos = (data ?? []).map((fila) => fila.municipio ?? "");
  return ordenarMunicipios([...municipiosBase(provincia), ...dinamicos]);
}

async function traerVendedores(limite = 5): Promise<Cooperativa[]> {
  const sb = cliente();
  const { data, error } = await sb
    .from("catalogo_vendedores")
    .select("*")
    .order("nombre", { ascending: true })
    .limit(limite);
  if (error) throw error;
  return ((data ?? []) as unknown as FilaVendedor[]).map(mapVendedor);
}

async function traerSectores(): Promise<string[]> {
  const sb = cliente();
  const { data, error } = await sb
    .from("catalogo_productos")
    .select("sector")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw error;
  const vistos = new Set<string>();
  const sectores: string[] = [];
  for (const fila of data ?? []) {
    if (fila.sector && !vistos.has(fila.sector)) {
      vistos.add(fila.sector);
      sectores.push(fila.sector);
    }
  }
  return sectores.slice(0, 6);
}

async function contarCatalogo(): Promise<{ vendedores: number; productos: number }> {
  const sb = cliente();
  const [vendedores, productos] = await Promise.all([
    sb.from("catalogo_vendedores").select("*", { count: "exact", head: true }),
    sb.from("catalogo_productos").select("*", { count: "exact", head: true }),
  ]);
  if (vendedores.error || productos.error) throw vendedores.error ?? productos.error;
  return {
    vendedores: vendedores.count ?? 0,
    productos: productos.count ?? 0,
  };
}

/** Snapshot empaquetado en el build, para el primer arranque sin red. */
async function leerSemilla(): Promise<CatalogoSnapshot | null> {
  if (!promesaSemilla) {
    promesaSemilla = (async () => {
      try {
        const descargado = await leerCache<CatalogoSnapshot>(CLAVE_DESCARGA);
        if (
          descargado?.valor &&
          Array.isArray(descargado.valor.productos) &&
          descargado.valor.productos.length > 0
        ) {
          return descargado.valor;
        }
      } catch {
        // IndexedDB no disponible; se usa el snapshot del build.
      }

      try {
        const res = await fetch(rutaLocal("/data/catalogo.json"), {
          cache: "force-cache",
        });
        if (!res.ok) return null;
        const json = (await res.json()) as CatalogoSnapshot;
        if (!Array.isArray(json.productos) || !Array.isArray(json.vendedores)) {
          return null;
        }
        return json;
      } catch {
        promesaSemilla = null;
        return null;
      }
    })();
  }
  return promesaSemilla;
}

export async function descargarCatalogoCompleto(
  onProgreso?: (hechos: number, total: number) => void
): Promise<CatalogoSnapshot> {
  const sb = cliente();
  const paso = 100;
  const productos: Producto[] = [];
  const cooperativas = new Map<string, Cooperativa>();
  const fotos: Record<string, FotoProducto> = {};
  let total = 0;
  let offset = 0;

  do {
    const { data, error, count } = await sb
      .from("catalogo_productos")
      .select(CAMPOS, { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(offset, offset + paso - 1);
    if (error) throw error;
    if (count != null) total = count;

    const filas = (data ?? []) as unknown as FilaCatalogo[];
    const pagina = mapFilas(filas);
    productos.push(...pagina.productos);
    pagina.cooperativas.forEach((valor, clave) => cooperativas.set(clave, valor));
    pagina.fotosPorProducto.forEach((foto, id) => {
      fotos[id] = foto;
    });
    offset += filas.length;
    onProgreso?.(productos.length, total);

    if (filas.length < paso || productos.length >= MAX_DESCARGA) break;
  } while (productos.length < total);

  let offsetVendedores = 0;
  do {
    const { data, error } = await sb
      .from("catalogo_vendedores")
      .select("*")
      .order("nombre", { ascending: true })
      .range(offsetVendedores, offsetVendedores + 199);
    if (error) throw error;
    const filas = (data ?? []) as unknown as FilaVendedor[];
    for (const fila of filas) {
      const cooperativa = mapVendedor(fila);
      cooperativas.set(cooperativa.id, cooperativa);
    }
    offsetVendedores += filas.length;
    if (filas.length < 200) break;
  } while (true);

  const snap: CatalogoSnapshot = {
    ts: Date.now(),
    productos,
    vendedores: Array.from(cooperativas.values()),
    fotos,
  };

  await guardarCache(CLAVE_DESCARGA, snap);
  cachePaginas.clear();
  promesaSemilla = Promise.resolve(snap);
  return snap;
}

export async function estadoCatalogoDescargado(): Promise<{
  productos: number;
  vendedores: number;
  ts: number;
} | null> {
  try {
    const guardado = await leerCache<CatalogoSnapshot>(CLAVE_DESCARGA);
    if (!guardado?.valor || !Array.isArray(guardado.valor.productos)) return null;
    return {
      productos: guardado.valor.productos.length,
      vendedores: guardado.valor.vendedores?.length ?? 0,
      ts: guardado.valor.ts || guardado.ts,
    };
  } catch {
    return null;
  }
}

export function invalidarCatalogo(): void {
  cachePaginas.clear();
  cacheVendedor.clear();
  memoriaProductos.clear();
  memoriaCoops.clear();
  ultimaPagina = null;
  promesaSemilla = null;
  void borrarCachePorPrefijo("cat:v3:").catch(() => {});
  void borrarCachePorPrefijo("cat:v2:").catch(() => {});
}

export function usePaginaCatalogo(
  filtros: FiltrosCatalogo,
  limite = LIMITE_CATALOGO
) {
  const clave = claveFiltros(filtros);
  const filtrosRef = useRef(filtros);
  filtrosRef.current = filtros;
  const claveRef = useRef(clave);
  claveRef.current = clave;

  const [pagina, setPagina] = useState<PaginaCatalogo>(() => {
    const enMemoria = cachePaginas.get(clave);
    if (enMemoria) return enMemoria;
    if (ultimaPagina?.clave === clave) return ultimaPagina.pagina;
    return paginaVacia();
  });
  const [paginaClave, setPaginaClave] = useState(clave);
  const [cargando, setCargando] = useState(!cachePaginas.has(clave));
  const [cargandoMas, setCargandoMas] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const generacion = useRef(0);

  useEffect(() => {
    const actual = ++generacion.current;
    const control = new AbortController();
    let activo = true;

    async function cargar() {
      const enMemoria = cachePaginas.get(clave);
      if (enMemoria) {
        setPagina(enMemoria);
        setPaginaClave(clave);
        setCargando(false);
      } else {
        setCargando(true);
        try {
          const guardada = await leerCache<PaginaCatalogo>(clavePagina(clave, 0));
          if (
            activo &&
            actual === generacion.current &&
            guardada?.valor &&
            Date.now() - guardada.ts < 10 * 60_000
          ) {
            setPagina(guardada.valor);
            setPaginaClave(clave);
            setCargando(false);
          }
        } catch {
          // IndexedDB no disponible.
        }
      }

      try {
        const fresca = await traerPagina(filtrosRef.current, 0, limite, control.signal);
        if (!activo || actual !== generacion.current) return;
        cachePaginas.set(clave, fresca);
        ultimaPagina = { clave, pagina: fresca };
        setPagina(fresca);
        setPaginaClave(clave);
        setError(null);
        void guardarCache(clavePagina(clave, 0), fresca).catch(() => {});
      } catch (e) {
        if (!activo || actual !== generacion.current) return;
        if (e instanceof DOMException && e.name === "AbortError") return;
        const semilla = await leerSemilla();
        if (!activo || actual !== generacion.current) return;
        if (semilla) {
          const deSemilla = paginaDesdeSnapshot(
            semilla,
            filtrosRef.current,
            0,
            limite
          );
          setPagina(deSemilla);
          setPaginaClave(clave);
          setError(null);
        } else {
          setError("No se pudo cargar el catálogo.");
        }
      } finally {
        if (activo && actual === generacion.current) setCargando(false);
      }
    }

    void cargar();
    return () => {
      activo = false;
      control.abort();
    };
  }, [clave, limite]);

  const hayMas = paginaClave === clave && pagina.productos.length < pagina.total;

  const cargarMas = useCallback(async () => {
    if (cargandoMas || cargando || !hayMas) return;
    if (paginaClave !== claveRef.current) return;
    const claveActual = claveRef.current;
    const base = cachePaginas.get(claveActual) ?? pagina;
    setCargandoMas(true);
    try {
      const siguiente = await traerPagina(
        filtrosRef.current,
        base.productos.length,
        limite
      );
      if (claveRef.current !== claveActual) return;
      setPagina((prev) => {
        const actual = cachePaginas.get(claveActual) ?? prev;
        const fusionada = fusionarPaginas(actual, siguiente);
        cachePaginas.set(claveActual, fusionada);
        ultimaPagina = { clave: claveActual, pagina: fusionada };
        void guardarCache(clavePagina(claveActual, 0), fusionada).catch(() => {});
        return fusionada;
      });
      setError(null);
    } catch {
      setError("No se pudieron cargar más productos.");
    } finally {
      setCargandoMas(false);
    }
  }, [cargando, cargandoMas, hayMas, limite, pagina, paginaClave]);

  return {
    pagina,
    cargando,
    cargandoMas,
    error,
    hayMas,
    cargarMas,
  };
}

export function useProducto(slug: string) {
  const inicial = slug ? memoriaProductos.get(`slug:${slug}`) ?? null : null;
  const [detalle, setDetalle] = useState<DetalleProducto | null>(inicial);
  const [cargando, setCargando] = useState(Boolean(slug) && !inicial);
  const [noEncontrado, setNoEncontrado] = useState(false);

  useEffect(() => {
    if (!slug) {
      setDetalle(null);
      setCargando(false);
      setNoEncontrado(false);
      return;
    }
    let activo = true;
    const enMemoria = memoriaProductos.get(`slug:${slug}`) ?? null;
    if (enMemoria) {
      setDetalle(enMemoria);
      setCargando(false);
    } else {
      setCargando(true);
    }

    traerProducto(slug)
      .then((res) => {
        if (!activo) return;
        setDetalle(res);
        setNoEncontrado(!res);
        setCargando(false);
      })
      .catch(async () => {
        if (!activo) return;
        if (!enMemoria) {
          const semilla = await leerSemilla();
          const encontrado = semilla?.productos.find((p) => p.slug === slug);
          if (activo && encontrado) {
            const coop = semilla?.vendedores.find((v) => v.id === encontrado.vendedor_id);
            if (coop) {
              setDetalle({
                producto: encontrado,
                cooperativa: coop,
                foto: semilla?.fotos[encontrado.id] ?? null,
              });
              setNoEncontrado(false);
              setCargando(false);
              return;
            }
          }
        }
        if (activo) {
          setNoEncontrado(!enMemoria);
          setCargando(false);
        }
      });

    return () => {
      activo = false;
    };
  }, [slug]);

  return { detalle, cargando, noEncontrado };
}

export function useVendedor(slug: string) {
  const inicial = slug ? cacheVendedor.get(slug) ?? null : null;
  const [cooperativa, setCooperativa] = useState<Cooperativa | null>(
    inicial?.cooperativa ?? (slug ? memoriaCoops.get(`slug:${slug}`) ?? null : null)
  );
  const [pagina, setPagina] = useState<PaginaCatalogo>(inicial?.pagina ?? paginaVacia());
  const [cargando, setCargando] = useState(Boolean(slug) && !inicial);

  useEffect(() => {
    if (!slug) {
      setCooperativa(null);
      setPagina(paginaVacia());
      setCargando(false);
      return;
    }
    let activo = true;
    const enMemoria = cacheVendedor.get(slug);
    if (enMemoria) {
      setCooperativa(enMemoria.cooperativa);
      setPagina(enMemoria.pagina);
      setCargando(false);
    } else {
      setCargando(true);
    }

    traerVendedor(slug)
      .then((res) => {
        if (!activo) return;
        if (!res) {
          setCooperativa(null);
          setPagina(paginaVacia());
          return;
        }
        cacheVendedor.set(slug, res);
        setCooperativa(res.cooperativa);
        setPagina(res.pagina);
      })
      .catch(async () => {
        if (!activo || enMemoria) return;
        const semilla = await leerSemilla();
        if (!activo || !semilla) return;
        const coop = semilla.vendedores.find((v) => v.slug === slug);
        if (!coop) return;
        const deSemilla = paginaDesdeSnapshot(
          semilla,
          { vendedorId: coop.id, orden: "relevancia" },
          0,
          50
        );
        setCooperativa(coop);
        setPagina(deSemilla);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [slug]);

  return { cooperativa, pagina, cargando };
}

export function useRelacionados(
  vendedorId: string | null,
  excluirId: string | null,
  limite = 4
) {
  const [pagina, setPagina] = useState<PaginaCatalogo>(paginaVacia());

  useEffect(() => {
    if (!vendedorId) {
      setPagina(paginaVacia());
      return;
    }
    let activo = true;

    function recortar(res: PaginaCatalogo): PaginaCatalogo {
      const productos = res.productos
        .filter((producto) => producto.id !== excluirId)
        .slice(0, limite);
      return { ...res, productos, total: productos.length };
    }

    traerPagina({ vendedorId, orden: "relevancia" }, 0, limite + 1)
      .then((res) => {
        if (activo) setPagina(recortar(res));
      })
      .catch(async () => {
        if (!activo) return;
        const semilla = await leerSemilla();
        if (!activo || !semilla) return;
        const res = paginaDesdeSnapshot(
          semilla,
          { vendedorId, orden: "relevancia" },
          0,
          limite + 1
        );
        setPagina(recortar(res));
      });

    return () => {
      activo = false;
    };
  }, [vendedorId, excluirId, limite]);

  return { pagina };
}

export function useFavoritosProductos(ids: string[]) {
  const clave = ids.join("|");
  const [pagina, setPagina] = useState<PaginaCatalogo>(() => {
    if (ids.length === 0) return paginaVacia();
    const productos: Producto[] = [];
    const cooperativas = new Map<string, Cooperativa>();
    const fotos = new Map<string, FotoProducto>();
    for (const id of ids) {
      const detalle = memoriaProductos.get(`id:${id}`);
      if (!detalle) continue;
      productos.push(detalle.producto);
      cooperativas.set(detalle.cooperativa.id, detalle.cooperativa);
      if (detalle.foto) fotos.set(id, detalle.foto);
    }
    return { productos, cooperativas, fotosPorProducto: fotos, total: productos.length };
  });
  const [cargando, setCargando] = useState(ids.length > 0);

  useEffect(() => {
    if (ids.length === 0) {
      setPagina(paginaVacia());
      setCargando(false);
      return;
    }
    let activo = true;
    setCargando(true);

    traerPorIds(ids)
      .then((res) => {
        if (!activo) return;
        setPagina(res);
        setCargando(false);
      })
      .catch(async () => {
        if (!activo) return;
        const semilla = await leerSemilla();
        if (!activo || !semilla) {
          setCargando(false);
          return;
        }
        const set = new Set(ids);
        const productos = semilla.productos.filter((p) => set.has(p.id));
        const cooperativas = new Map<string, Cooperativa>();
        const fotos = new Map<string, FotoProducto>();
        for (const producto of productos) {
          const coop = semilla.vendedores.find((v) => v.id === producto.vendedor_id);
          if (coop) cooperativas.set(coop.id, coop);
          const foto = semilla.fotos[producto.id];
          if (foto) fotos.set(producto.id, foto);
        }
        setPagina({
          productos,
          cooperativas,
          fotosPorProducto: fotos,
          total: productos.length,
        });
        setCargando(false);
      });

    return () => {
      activo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  return { pagina, cargando };
}

export function useProvincias() {
  const [provincias, setProvincias] = useState<string[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    traerProvincias()
      .then((res) => {
        if (!activo) return;
        setProvincias(res);
        setCargando(false);
      })
      .catch(async () => {
        if (!activo) return;
        const semilla = await leerSemilla();
        const unicas = Array.from(
          new Set((semilla?.vendedores ?? []).map((v) => v.provincia))
        ).sort();
        if (activo) {
          setProvincias(unicas);
          setCargando(false);
        }
      });
    return () => {
      activo = false;
    };
  }, []);

  return { provincias, cargando };
}

export function useMunicipios(provincia: string) {
  const [municipios, setMunicipios] = useState<string[]>(() =>
    ordenarMunicipios(municipiosBase(provincia))
  );
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    if (!provincia || provincia === "todas") {
      setMunicipios([]);
      setCargando(false);
      return;
    }
    let activo = true;
    setMunicipios(ordenarMunicipios(municipiosBase(provincia)));
    setCargando(true);

    traerMunicipios(provincia)
      .then((res) => {
        if (!activo) return;
        setMunicipios(res);
        setCargando(false);
      })
      .catch(async () => {
        if (!activo) return;
        const semilla = await leerSemilla();
        const dinamicos = (semilla?.vendedores ?? [])
          .filter((v) => v.provincia === provincia)
          .map((v) => v.municipio);
        setMunicipios(
          ordenarMunicipios([...municipiosBase(provincia), ...dinamicos])
        );
        setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [provincia]);

  return { municipios, cargando };
}

export function useInicio(limite = 9) {
  const [portada, setPortada] = useState<PaginaCatalogo>(paginaVacia());
  const [vendedores, setVendedores] = useState<Cooperativa[]>([]);
  const [sectores, setSectores] = useState<string[]>([]);
  const [totalVendedores, setTotalVendedores] = useState(0);
  const [totalProductos, setTotalProductos] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [barajando, setBarajando] = useState(false);
  const totalRef = useRef(0);

  useEffect(() => {
    let activo = true;

    async function cargar() {
      try {
        const [coops, sectoresRed, conteo] = await Promise.all([
          traerVendedores(5),
          traerSectores(),
          contarCatalogo(),
        ]);
        if (!activo) return;
        totalRef.current = conteo.productos;
        const pagina = await traerInicio(limite, conteo.productos);
        if (!activo) return;
        setPortada(pagina);
        setVendedores(coops);
        setSectores(sectoresRed);
        setTotalVendedores(conteo.vendedores);
        setTotalProductos(conteo.productos);
      } catch {
        const semilla = await leerSemilla();
        if (!activo || !semilla) return;
        const coops = semilla.vendedores.slice(0, 5);
        const unicos = new Set<string>();
        const listaSectores: string[] = [];
        for (const producto of semilla.productos) {
          if (producto.sector && !unicos.has(producto.sector)) {
            unicos.add(producto.sector);
            listaSectores.push(producto.sector);
          }
        }
        totalRef.current = semilla.productos.length;
        setPortada(paginaAleatoriaDesdeSnapshot(semilla, limite));
        setVendedores(coops);
        setSectores(listaSectores.slice(0, 6));
        setTotalVendedores(semilla.vendedores.length);
        setTotalProductos(semilla.productos.length);
      } finally {
        if (activo) setCargando(false);
      }
    }

    void cargar();
    return () => {
      activo = false;
    };
  }, [limite]);

  const barajar = useCallback(async () => {
    if (barajando) return;
    setBarajando(true);
    try {
      const excluir = portada.productos.map((producto) => producto.id);
      const pagina = await traerInicio(
        limite,
        totalRef.current || totalProductos || undefined,
        excluir
      );
      if (pagina.productos.length > 0) {
        setPortada(pagina);
        if (pagina.total > 0) {
          totalRef.current = pagina.total;
          setTotalProductos(pagina.total);
        }
      }
    } catch {
      // Si falla, conservamos la selección actual.
    } finally {
      setBarajando(false);
    }
  }, [barajando, limite, portada.productos, totalProductos]);

  return {
    portada,
    vendedores,
    sectores,
    totalVendedores,
    totalProductos,
    cargando,
    barajando,
    barajar,
  };
}
