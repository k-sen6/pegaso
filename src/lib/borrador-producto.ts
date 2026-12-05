import { borrarCache, guardarCache, leerCache } from "@/lib/db-local";
import type { ProductoForm } from "@/lib/producto-form";

export interface BorradorProducto {
  form: ProductoForm;
  paso: number;
  revisando: boolean;
  actualizado: number;
}

function clave(userId: string): string {
  return `borrador-producto:${userId}`;
}

export async function guardarBorrador(
  userId: string,
  borrador: Omit<BorradorProducto, "actualizado">
): Promise<void> {
  await guardarCache<BorradorProducto>(clave(userId), {
    ...borrador,
    actualizado: Date.now(),
  });
}

export async function leerBorrador(
  userId: string
): Promise<BorradorProducto | undefined> {
  const entrada = await leerCache<BorradorProducto>(clave(userId));
  return entrada?.valor;
}

export async function borrarBorrador(userId: string): Promise<void> {
  await borrarCache(clave(userId));
}
