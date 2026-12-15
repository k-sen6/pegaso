import { SECTORES } from "@/lib/perfil-opciones";
import type { CondicionProducto } from "@/lib/catalogo";
import type { MonedaProducto } from "@/lib/precio";

export const PASOS_PRODUCTO = 6;

export interface ProductoForm {
  nombre: string;
  descripcion: string;
  moneda: MonedaProducto;
  precio_cup: number;
  precio_usd: number;
  precio_anterior_cup: number;
  precio_anterior_usd: number;
  condicion: CondicionProducto | "";
  envio_disponible: boolean;
  garantia_dias: number;
  sector: string;
  destacado: boolean;
  miniatura: string | null;
  fotoActual: string | null;
  blob: Blob | null;
  cardBlob: Blob | null;
  thumbBlob: Blob | null;
  fotoId: string | null;
  pesoBytes: number;
  pesoCard: number;
  pesoThumb: number;
  pesoOriginal: number;
  ancho: number;
  alto: number;
  quitarFoto: boolean;
}

export const FORM_VACIO: ProductoForm = {
  nombre: "",
  descripcion: "",
  moneda: "CUP",
  precio_cup: 0,
  precio_usd: 0,
  precio_anterior_cup: 0,
  precio_anterior_usd: 0,
  condicion: "",
  envio_disponible: false,
  garantia_dias: 0,
  sector: "agroalimentario",
  destacado: false,
  miniatura: null,
  fotoActual: null,
  blob: null,
  cardBlob: null,
  thumbBlob: null,
  fotoId: null,
  pesoBytes: 0,
  pesoCard: 0,
  pesoThumb: 0,
  pesoOriginal: 0,
  ancho: 0,
  alto: 0,
  quitarFoto: false,
};

export function validarPaso(paso: number, form: ProductoForm): string | null {
  if (paso === 0 && !form.nombre.trim()) {
    return "Escribe el nombre de tu producto para continuar.";
  }
  if (paso === 1 && !SECTORES.some((s) => s.valor === form.sector)) {
    return "Selecciona el sector de tu producto.";
  }
  if (paso === 3) {
    const precio = form.moneda === "USD" ? form.precio_usd : form.precio_cup;
    const anterior =
      form.moneda === "USD"
        ? form.precio_anterior_usd
        : form.precio_anterior_cup;
    if (!Number.isFinite(precio) || precio <= 0) {
      return `Escribe un precio mayor que 0 en ${form.moneda}.`;
    }
    if (anterior > 0 && anterior <= precio) {
      return "El precio anterior debe ser mayor que el precio actual.";
    }
    if (form.garantia_dias < 0) {
      return "La garantía no puede ser negativa.";
    }
  }
  return null;
}

export function formTieneDatos(form: ProductoForm): boolean {
  return Boolean(
    form.nombre.trim() ||
      form.descripcion.trim() ||
      form.moneda !== FORM_VACIO.moneda ||
      form.precio_cup > 0 ||
      form.precio_usd > 0 ||
      form.precio_anterior_cup > 0 ||
      form.precio_anterior_usd > 0 ||
      form.condicion ||
      form.envio_disponible ||
      form.garantia_dias > 0 ||
      form.miniatura ||
      form.fotoActual ||
      form.blob ||
      form.destacado ||
      form.sector !== FORM_VACIO.sector
  );
}
