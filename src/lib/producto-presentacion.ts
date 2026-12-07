import type { CondicionProducto, Producto } from "@/lib/catalogo";

export type TonoEtiqueta = "primary" | "accent" | "warning" | "neutral";

export interface EtiquetaProducto {
  texto: string;
  tono: TonoEtiqueta;
}

const DIA_MS = 86_400_000;
const DIAS_NUEVO = 21;

function normalizar(valor: string): string {
  return valor
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function descuentoProducto(
  producto: Pick<Producto, "precio_cup" | "precio_anterior_cup">
): number | null {
  const anterior = producto.precio_anterior_cup;
  if (!anterior || anterior <= producto.precio_cup || producto.precio_cup <= 0) {
    return null;
  }
  const porcentaje = Math.round((1 - producto.precio_cup / anterior) * 100);
  return porcentaje > 0 && porcentaje < 100 ? porcentaje : null;
}

export function esProductoNuevo(
  created_at: string | null | undefined,
  dias = DIAS_NUEVO
): boolean {
  if (!created_at) return false;
  const fecha = new Date(created_at).getTime();
  if (!Number.isFinite(fecha)) return false;
  return Date.now() - fecha <= dias * DIA_MS;
}

export function valoracionProducto(
  producto: Pick<Producto, "valoracion_promedio" | "valoraciones_count">
): { promedio: number; count: number } | null {
  const count = producto.valoraciones_count ?? 0;
  const promedio = producto.valoracion_promedio;
  if (count <= 0 || promedio == null || !Number.isFinite(promedio)) return null;
  return {
    promedio: Math.min(5, Math.max(0, Number(promedio))),
    count,
  };
}

export function condicionTexto(
  condicion: CondicionProducto | null | undefined
): string | null {
  if (condicion === "nuevo") return "Nuevo";
  if (condicion === "usado") return "Usado";
  if (condicion === "reacondicionado") return "Reacondicionado";
  return null;
}

export function envioTexto(envio_disponible: boolean | undefined): string | null {
  return envio_disponible ? "Envío disponible" : null;
}

export function garantiaTexto(garantia_dias: number | null | undefined): string | null {
  if (!garantia_dias || garantia_dias <= 0) return null;
  return garantia_dias === 1
    ? "Garantía 1 día"
    : `Garantía ${garantia_dias} días`;
}

export function etiquetasProducto(
  producto: Producto,
  limite = 2
): EtiquetaProducto[] {
  const etiquetas: EtiquetaProducto[] = [];
  const manuales = new Set((producto.etiquetas ?? []).map(normalizar));
  const descuento = descuentoProducto(producto);
  const valoracion = valoracionProducto(producto);

  if (descuento) {
    etiquetas.push({ texto: `-${descuento}%`, tono: "primary" });
  } else if (manuales.has("oferta")) {
    etiquetas.push({ texto: "Oferta", tono: "primary" });
  }

  if (esProductoNuevo(producto.created_at)) {
    etiquetas.push({ texto: "Nuevo", tono: "accent" });
  }

  if (valoracion && valoracion.count >= 5 && valoracion.promedio >= 4.5) {
    etiquetas.push({ texto: "Popular", tono: "warning" });
  }

  if (producto.destacado) {
    etiquetas.push({ texto: "Destacado", tono: "neutral" });
  }

  if (manuales.has("exclusivo")) {
    etiquetas.push({ texto: "Exclusivo", tono: "neutral" });
  }

  const vistos = new Set<string>();
  return etiquetas
    .filter((etiqueta) => {
      const clave = etiqueta.texto.toLowerCase();
      if (vistos.has(clave)) return false;
      vistos.add(clave);
      return true;
    })
    .slice(0, Math.max(0, limite));
}
