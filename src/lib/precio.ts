export type MonedaProducto = "CUP" | "USD";

export const MONEDAS: { valor: MonedaProducto; etiqueta: string }[] = [
  { valor: "CUP", etiqueta: "CUP" },
  { valor: "USD", etiqueta: "USD" },
];

export function esMoneda(valor: unknown): valor is MonedaProducto {
  return valor === "CUP" || valor === "USD";
}

/** Formatea un precio sin convertir moneda. */
export function formatearPrecio(moneda: MonedaProducto, valor: number): string {
  const numero = Number.isFinite(valor) ? valor : 0;
  if (moneda === "USD") {
    const texto = new Intl.NumberFormat("es-ES", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numero);
    return `$${texto} USD`;
  }
  const texto = new Intl.NumberFormat("es-ES", {
    maximumFractionDigits: 0,
  }).format(numero);
  return `${texto} CUP`;
}

/** Compatibilidad con pantallas antiguas que solo manejaban CUP. */
export function formatoPrecioCup(precio_cup: number): string {
  return formatearPrecio("CUP", precio_cup);
}

export function descuentoPrecio(
  actual: number | null | undefined,
  anterior: number | null | undefined
): number | null {
  if (typeof actual !== "number" || typeof anterior !== "number") return null;
  if (actual <= 0 || anterior <= actual) return null;
  const porcentaje = Math.round((1 - actual / anterior) * 100);
  return porcentaje > 0 && porcentaje < 100 ? porcentaje : null;
}

export interface ProductoConPrecio {
  moneda?: MonedaProducto | null;
  precio_cup: number;
  precio_usd?: number | null;
  precio_anterior_cup?: number | null;
  precio_anterior_usd?: number | null;
}

export interface PrecioProducto {
  moneda: MonedaProducto;
  valor: number;
  anterior: number | null;
  texto: string;
  textoAnterior: string | null;
  descuento: number | null;
}

/** Resuelve el precio visible de un producto sin convertir moneda. */
export function precioProducto(producto: ProductoConPrecio): PrecioProducto {
  const moneda: MonedaProducto = producto.moneda === "USD" ? "USD" : "CUP";
  const valor =
    moneda === "USD"
      ? Number(producto.precio_usd ?? 0)
      : Number(producto.precio_cup ?? 0);
  const anteriorBruto =
    moneda === "USD" ? producto.precio_anterior_usd : producto.precio_anterior_cup;
  const anterior =
    anteriorBruto != null && Number(anteriorBruto) > valor
      ? Number(anteriorBruto)
      : null;
  return {
    moneda,
    valor,
    anterior,
    texto: formatearPrecio(moneda, valor),
    textoAnterior: anterior == null ? null : formatearPrecio(moneda, anterior),
    descuento: descuentoPrecio(valor, anterior),
  };
}
