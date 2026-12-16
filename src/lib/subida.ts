import type { SupabaseClient } from "@supabase/supabase-js";
import type { PegasoTypes } from "@/lib/supabase";

export interface BlobsFoto {
  full: Blob;
  card: Blob;
  thumb: Blob;
}

export interface UrlsFoto {
  url: string;
  cardUrl: string;
  thumbUrl: string;
}

export const MAX_FOTO_PESO_BYTES = 900 * 1024; // peso final por imagen optimizada
export const MAX_PRODUCTOS_POR_VENDEDOR = 50;
export const MAX_FOTOS_GALERIA_POR_USUARIO = 30;

function extension(blob: Blob): string {
  if (blob.type.includes("jpeg")) return "jpg";
  if (blob.type.includes("png")) return "png";
  return "webp";
}

function rutaDesdeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const marca = "/storage/v1/object/public/fotos/";
  const i = url.indexOf(marca);
  if (i === -1) return null;
  try {
    return decodeURIComponent(url.slice(i + marca.length));
  } catch {
    return url.slice(i + marca.length);
  }
}

/** Borra archivos del bucket a partir de URLs públicas (ignora fallos). */
export async function borrarFotosStorage(
  sb: SupabaseClient<PegasoTypes>,
  urls: Array<string | null | undefined>
): Promise<void> {
  const rutas = Array.from(new Set(urls.map(rutaDesdeUrl).filter((r): r is string => Boolean(r))));
  if (rutas.length === 0) return;
  await sb.storage.from("fotos").remove(rutas).catch(() => {});
}

/** Sube la foto en tres tamaños con caché de un año. */
export async function subirFoto(
  sb: SupabaseClient<PegasoTypes>,
  userId: string,
  blobs: BlobsFoto,
  baseRuta?: string
): Promise<UrlsFoto> {
  const base =
    baseRuta ??
    `${userId}/prod-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const entradas = [
    [`${base}.${extension(blobs.full)}`, blobs.full],
    [`${base}-card.${extension(blobs.card)}`, blobs.card],
    [`${base}-thumb.${extension(blobs.thumb)}`, blobs.thumb],
  ] as const;

  const resultados = await Promise.all(
    entradas.map(([ruta, blob]) =>
      sb.storage.from("fotos").upload(ruta, blob, {
        contentType: blob.type || "image/webp",
        cacheControl: "31536000",
        upsert: true,
      })
    )
  );

  const fallo = resultados.find((r) => r.error);
  if (fallo?.error) throw fallo.error;

  const url = (ruta: string) => sb.storage.from("fotos").getPublicUrl(ruta).data.publicUrl;

  return {
    url: url(entradas[0][0]),
    cardUrl: url(entradas[1][0]),
    thumbUrl: url(entradas[2][0]),
  };
}

/** Sube una imagen única para el avatar cuadrado de la tienda. */
export async function subirAvatar(
  sb: SupabaseClient<PegasoTypes>,
  userId: string,
  blob: Blob
): Promise<string> {
  const ruta = `${userId}/perfil/avatar-${Date.now()}.${extension(blob)}`;
  const { error } = await sb.storage.from("fotos").upload(ruta, blob, {
    contentType: blob.type || "image/webp",
    cacheControl: "31536000",
    upsert: true,
  });
  if (error) throw error;
  return sb.storage.from("fotos").getPublicUrl(ruta).data.publicUrl;
}

export const MAX_COMPROBANTE_BYTES = 2 * 1024 * 1024;

/** Sube un comprobante al bucket privado y devuelve su ruta interna. */
export async function subirComprobante(
  sb: SupabaseClient<PegasoTypes>,
  userId: string,
  file: File
): Promise<string> {
  const ruta = `${userId}/pago-${Date.now()}.${extension(file)}`;
  const { error } = await sb.storage.from("comprobantes").upload(ruta, file, {
    contentType: file.type || "image/jpeg",
    cacheControl: "3600",
    upsert: false,
  });
  if (error) throw error;
  return ruta;
}

/** URL firmada temporal para que el admin o el dueño vea un comprobante. */
export async function urlComprobante(
  sb: SupabaseClient<PegasoTypes>,
  ruta: string | null | undefined
): Promise<string | null> {
  if (!ruta) return null;
  const { data, error } = await sb.storage
    .from("comprobantes")
    .createSignedUrl(ruta, 3600);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}
