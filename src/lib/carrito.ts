"use client";

import { useSyncExternalStore } from "react";
import type { Cooperativa, Producto } from "@/lib/catalogo";
import { precioProducto, type MonedaProducto } from "@/lib/precio";

export interface ItemCarrito {
  productoId: string;
  slug: string;
  nombre: string;
  moneda: MonedaProducto;
  precio: number;
  cantidad: number;
  fotoUrl?: string | null;
  vendedorId: string;
  vendedorNombre: string;
  vendedorSlug: string;
  telefono: string | null;
}

export interface DatosCarrito {
  vendedorId: string | null;
  vendedorNombre: string;
  vendedorSlug: string;
  telefono: string | null;
  items: ItemCarrito[];
}

export interface EstadoCarrito extends DatosCarrito {
  abierto: boolean;
  conflicto: ItemCarrito | null;
}

const CLAVE = "pegaso:carrito:v1";

const VACIO: EstadoCarrito = {
  vendedorId: null,
  vendedorNombre: "",
  vendedorSlug: "",
  telefono: null,
  items: [],
  abierto: false,
  conflicto: null,
};

let estado: EstadoCarrito = VACIO;
let hidratado = false;
const suscriptores = new Set<() => void>();

function notificar() {
  suscriptores.forEach((fn) => fn());
}

function guardar() {
  if (typeof window === "undefined") return;
  try {
    const datos: DatosCarrito = {
      vendedorId: estado.vendedorId,
      vendedorNombre: estado.vendedorNombre,
      vendedorSlug: estado.vendedorSlug,
      telefono: estado.telefono,
      items: estado.items,
    };
    window.localStorage.setItem(CLAVE, JSON.stringify(datos));
  } catch {
    // Sin almacenamiento: el carrito vive solo en esta sesión.
  }
}

function hidratar() {
  if (hidratado || typeof window === "undefined") return;
  hidratado = true;
  try {
    const crudo = window.localStorage.getItem(CLAVE);
    if (!crudo) return;
    const datos = JSON.parse(crudo) as Partial<DatosCarrito>;
    if (!Array.isArray(datos.items)) return;
    const items = datos.items
      .map((item): ItemCarrito | null => {
        const i = item as Partial<ItemCarrito> & { precioCup?: number };
        const precio = Number.isFinite(i.precio)
          ? Number(i.precio)
          : Number(i.precioCup);
        if (
          !i ||
          typeof i.productoId !== "string" ||
          typeof i.nombre !== "string" ||
          typeof i.vendedorId !== "string" ||
          !Number.isFinite(precio) ||
          !Number.isFinite(i.cantidad) ||
          Number(i.cantidad) <= 0
        ) {
          return null;
        }
        return {
          productoId: i.productoId,
          slug: typeof i.slug === "string" ? i.slug : "",
          nombre: i.nombre,
          moneda: i.moneda === "USD" ? "USD" : "CUP",
          precio,
          cantidad: Number(i.cantidad),
          fotoUrl: typeof i.fotoUrl === "string" ? i.fotoUrl : null,
          vendedorId: i.vendedorId,
          vendedorNombre:
            typeof i.vendedorNombre === "string" ? i.vendedorNombre : "",
          vendedorSlug:
            typeof i.vendedorSlug === "string" ? i.vendedorSlug : "",
          telefono: typeof i.telefono === "string" ? i.telefono : null,
        };
      })
      .filter((i): i is ItemCarrito => i !== null);
    if (!items.length) return;
    estado = {
      ...VACIO,
      vendedorId: typeof datos.vendedorId === "string" ? datos.vendedorId : null,
      vendedorNombre: typeof datos.vendedorNombre === "string" ? datos.vendedorNombre : "",
      vendedorSlug: typeof datos.vendedorSlug === "string" ? datos.vendedorSlug : "",
      telefono: typeof datos.telefono === "string" ? datos.telefono : null,
      items,
    };
  } catch {
    // Carrito corrupto: se ignora.
  }
}

function fijar(siguiente: EstadoCarrito, persistir = true) {
  estado = siguiente;
  if (persistir) guardar();
  notificar();
}

function fusionar(items: ItemCarrito[], item: ItemCarrito): ItemCarrito[] {
  const existente = items.find((i) => i.productoId === item.productoId);
  if (!existente) return [...items, item];
  return items.map((i) =>
    i.productoId === item.productoId
      ? { ...i, cantidad: i.cantidad + item.cantidad }
      : i
  );
}

function itemDesde(producto: Producto, cooperativa: Cooperativa | null, fotoUrl?: string | null): ItemCarrito {
  const precio = precioProducto(producto);
  return {
    productoId: producto.id,
    slug: producto.slug,
    nombre: producto.nombre,
    moneda: precio.moneda,
    precio: precio.valor,
    cantidad: 1,
    fotoUrl: fotoUrl ?? null,
    vendedorId: producto.vendedor_id,
    vendedorNombre: cooperativa?.nombre ?? "",
    vendedorSlug: cooperativa?.slug ?? "",
    telefono: cooperativa?.telefono ?? null,
  };
}

export const carrito = {
  suscribir(fn: () => void) {
    suscriptores.add(fn);
    return () => suscriptores.delete(fn);
  },
  obtener(): EstadoCarrito {
    hidratar();
    return estado;
  },
  agregar(producto: Producto, cooperativa: Cooperativa | null, fotoUrl?: string | null): "ok" | "conflicto" {
    hidratar();
    const item = itemDesde(producto, cooperativa, fotoUrl);
    if (estado.items.length > 0 && estado.vendedorId !== item.vendedorId) {
      fijar({ ...estado, conflicto: item, abierto: true }, false);
      return "conflicto";
    }
    fijar({
      ...estado,
      vendedorId: producto.vendedor_id,
      vendedorNombre: cooperativa?.nombre ?? estado.vendedorNombre,
      vendedorSlug: cooperativa?.slug ?? estado.vendedorSlug,
      telefono: cooperativa?.telefono ?? estado.telefono,
      items: fusionar(estado.items, item),
      abierto: true,
      conflicto: null,
    });
    return "ok";
  },
  confirmarConflicto() {
    hidratar();
    const item = estado.conflicto;
    if (!item) return;
    fijar({
      ...estado,
      vendedorId: item.vendedorId,
      vendedorNombre: item.vendedorNombre,
      vendedorSlug: item.vendedorSlug,
      telefono: item.telefono,
      items: [item],
      abierto: true,
      conflicto: null,
    });
  },
  cancelarConflicto() {
    fijar({ ...estado, conflicto: null }, false);
  },
  abrir() {
    hidratar();
    fijar({ ...estado, abierto: true }, false);
  },
  cerrar() {
    fijar({ ...estado, abierto: false, conflicto: null }, false);
  },
  cambiarCantidad(productoId: string, delta: number) {
    hidratar();
    const items = estado.items
      .map((i) =>
        i.productoId === productoId ? { ...i, cantidad: i.cantidad + delta } : i
      )
      .filter((i) => i.cantidad > 0);
    if (!items.length) {
      fijar({ ...VACIO }, true);
      return;
    }
    fijar({ ...estado, items }, true);
  },
  quitar(productoId: string) {
    hidratar();
    const items = estado.items.filter((i) => i.productoId !== productoId);
    if (!items.length) {
      fijar({ ...VACIO }, true);
      return;
    }
    fijar({ ...estado, items }, true);
  },
  vaciar() {
    fijar({ ...VACIO }, true);
  },
};

export const carritoServidor = VACIO;

export function useCarrito(): EstadoCarrito {
  return useSyncExternalStore(carrito.suscribir, carrito.obtener, () => carritoServidor);
}

export function totalesCarrito(items: ItemCarrito[]) {
  return items.reduce(
    (acc, item) => {
      acc.unidades += item.cantidad;
      if (item.moneda === "USD") {
        acc.totalUsd += item.precio * item.cantidad;
      } else {
        acc.totalCup += item.precio * item.cantidad;
      }
      return acc;
    },
    { unidades: 0, totalCup: 0, totalUsd: 0 }
  );
}
