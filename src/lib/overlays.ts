type Overlay = {
  id: string;
  cerrar: () => void;
};

const pila: Overlay[] = [];

export function registrarOverlay(overlay: Overlay) {
  quitarOverlay(overlay.id);
  pila.push(overlay);
}

export function quitarOverlay(id: string) {
  const indice = pila.findIndex((overlay) => overlay.id === id);
  if (indice >= 0) pila.splice(indice, 1);
}

/** Cierra solo la capa superior. Devuelve false si no hay nada abierto. */
export function cerrarOverlaySuperior(): boolean {
  const superior = pila[pila.length - 1];
  if (!superior) return false;
  superior.cerrar();
  return true;
}
