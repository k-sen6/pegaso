"use client";

import { useSyncExternalStore } from "react";

const CLAVE = "pegaso:favoritos:v1";
const VACIO: string[] = [];

let ids: string[] = VACIO;
let hidratado = false;
const suscriptores = new Set<() => void>();

function notificar() {
  suscriptores.forEach((fn) => fn());
}

function guardar() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(ids));
  } catch {
    // Sin almacenamiento: los favoritos viven solo en esta sesión.
  }
}

function hidratar() {
  if (hidratado || typeof window === "undefined") return;
  hidratado = true;
  try {
    const crudo = window.localStorage.getItem(CLAVE);
    if (!crudo) return;
    const datos: unknown = JSON.parse(crudo);
    if (!Array.isArray(datos)) return;
    ids = Array.from(
      new Set(datos.filter((id): id is string => typeof id === "string"))
    );
  } catch {
    ids = VACIO;
  }
}

function fijar(siguiente: string[]) {
  ids = siguiente;
  guardar();
  notificar();
}

export const favoritos = {
  suscribir(fn: () => void) {
    suscriptores.add(fn);
    return () => suscriptores.delete(fn);
  },
  obtener(): string[] {
    hidratar();
    return ids;
  },
  alternar(id: string) {
    hidratar();
    fijar(ids.includes(id) ? ids.filter((actual) => actual !== id) : [id, ...ids]);
  },
  quitar(id: string) {
    hidratar();
    if (ids.includes(id)) fijar(ids.filter((actual) => actual !== id));
  },
  tiene(id: string) {
    hidratar();
    return ids.includes(id);
  },
};

export function useFavoritos(): string[] {
  return useSyncExternalStore(
    favoritos.suscribir,
    favoritos.obtener,
    () => VACIO
  );
}
