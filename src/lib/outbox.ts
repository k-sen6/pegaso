"use client";

import { supabase } from "@/lib/supabase";
import { hidratarSesion } from "@/lib/sesion";
import {
  borrarPendiente,
  guardarPendiente,
  listarPendientes,
  type Pendiente,
} from "@/lib/db-local";
import { borrarFotosStorage, subirFoto } from "@/lib/subida";
import { esDuplicado, nuevoId } from "@/lib/ids";
import type { CondicionProducto } from "@/lib/catalogo";

export type DatosProducto = {
  nombre: string;
  descripcion: string;
  moneda?: "CUP" | "USD";
  precio_cup: number;
  precio_usd?: number | null;
  precio_anterior_cup?: number | null;
  precio_anterior_usd?: number | null;
  condicion?: CondicionProducto | null;
  envio_disponible?: boolean;
  garantia_dias?: number | null;
  sector: string;
  destacado: boolean;
  vendedor_id: string;
  slug?: string;
};

export function nuevoPendiente(
  tipo: Pendiente["tipo"],
  datos: DatosProducto,
  opciones: {
    productoId?: string;
    fotoId?: string;
    foto?: Pendiente["foto"];
    quitarFoto?: boolean;
  } = {}
): Pendiente {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    tipo,
    datos,
    productoId: opciones.productoId ?? (tipo === "producto-crear" ? nuevoId() : undefined),
    fotoId: opciones.fotoId ?? (opciones.foto ? nuevoId() : undefined),
    foto: opciones.foto,
    quitarFoto: opciones.quitarFoto,
    intentos: 0,
    creado: Date.now(),
  };
}

let enCurso: Promise<number> | null = null;

/**
 * Reintenta la cola offline. Devuelve cuántos elementos se completaron.
 * Una sola ejecución a la vez: dos vaciados simultáneos duplicaban productos.
 */
export function procesarPendientes(): Promise<number> {
  if (enCurso) return enCurso;
  enCurso = ejecutarPendientes().finally(() => {
    enCurso = null;
  });
  return enCurso;
}

async function ejecutarPendientes(): Promise<number> {
  if (!supabase || typeof navigator === "undefined" || !navigator.onLine) {
    return 0;
  }
  const pendientes = await listarPendientes();
  // Sin cola no se toca auth ni la red: evita bloquear el arranque.
  if (pendientes.length === 0) return 0;

  const sb = supabase;
  let completados = 0;

  let planActivo = false;
  try {
    const sesion = await hidratarSesion();
    const user = sesion?.user;
    if (user) {
      const { data: plan } = await sb
        .from("suscripciones")
        .select("id")
        .eq("vendedor_id", user.id)
        .eq("estado", "activo")
        .gt("vence_en", new Date().toISOString())
        .limit(1)
        .maybeSingle();
      planActivo = Boolean(plan);
    }
  } catch {
    return 0;
  }

  for (const p of pendientes) {
    try {
      if (!planActivo && p.tipo !== "producto-borrar") continue;

      if (p.tipo === "producto-borrar" && p.productoId) {
        const { data: fotosPrev } = await sb
          .from("fotos")
          .select("url, card_url, thumb_url")
          .eq("producto_id", p.productoId);
        const { error } = await sb
          .from("productos")
          .delete()
          .eq("id", p.productoId);
        if (error && !esDuplicado(error)) throw error;
        await sb.from("fotos").delete().eq("producto_id", p.productoId);
        await borrarFotosStorage(
          sb,
          (fotosPrev ?? []).flatMap((f) => [f.url, f.card_url, f.thumb_url])
        );
      } else {
        const datos = p.datos as unknown as DatosProducto;
        const productoId =
          p.productoId ?? (p.tipo === "producto-crear" ? nuevoId() : undefined);
        const fotoId = p.fotoId ?? (p.foto ? nuevoId() : undefined);
        let urls: Awaited<ReturnType<typeof subirFoto>> | null = null;
        if (p.foto) {
          urls = await subirFoto(
            sb,
            datos.vendedor_id,
            {
              full: p.foto.full,
              card: p.foto.card,
              thumb: p.foto.thumb,
            },
            `${datos.vendedor_id}/${productoId}-${fotoId}`
          );
        }

        if (p.tipo === "producto-crear") {
          const { error } = await sb.from("productos").insert({
            id: productoId,
            nombre: datos.nombre,
            descripcion: datos.descripcion,
            moneda: datos.moneda ?? "CUP",
            precio_cup: datos.precio_cup,
            precio_usd: datos.precio_usd ?? null,
            precio_anterior_cup: datos.precio_anterior_cup ?? null,
            precio_anterior_usd: datos.precio_anterior_usd ?? null,
            condicion: datos.condicion ?? null,
            envio_disponible: datos.envio_disponible ?? false,
            garantia_dias: datos.garantia_dias ?? null,
            sector: datos.sector,
            destacado: datos.destacado,
            vendedor_id: datos.vendedor_id,
            slug: datos.slug ?? `producto-${Date.now().toString(36)}`,
          });
          if (error && !esDuplicado(error)) throw error;
        } else if (p.tipo === "producto-editar" && productoId) {
          const { error } = await sb
            .from("productos")
            .update({
              nombre: datos.nombre,
              descripcion: datos.descripcion,
              moneda: datos.moneda ?? "CUP",
              precio_cup: datos.precio_cup,
              precio_usd: datos.precio_usd ?? null,
              precio_anterior_cup: datos.precio_anterior_cup ?? null,
              precio_anterior_usd: datos.precio_anterior_usd ?? null,
              condicion: datos.condicion ?? null,
              envio_disponible: datos.envio_disponible ?? false,
              garantia_dias: datos.garantia_dias ?? null,
              sector: datos.sector,
              destacado: datos.destacado,
            })
            .eq("id", productoId);
          if (error) throw error;
          if (p.quitarFoto || urls) {
            const { data: fotosPrev } = await sb
              .from("fotos")
              .select("url, card_url, thumb_url")
              .eq("producto_id", productoId);
            if ((fotosPrev ?? []).length > 0) {
              await sb.from("fotos").delete().eq("producto_id", productoId);
              await borrarFotosStorage(
                sb,
                (fotosPrev ?? []).flatMap((f) => [f.url, f.card_url, f.thumb_url])
              );
            }
          }
        }

        if (urls && productoId) {
          const { error } = await sb.from("fotos").insert({
            id: fotoId,
            producto_id: productoId,
            nombre_producto: datos.nombre,
            url: urls.url,
            card_url: urls.cardUrl,
            thumb_url: urls.thumbUrl,
            peso_bytes: p.foto?.peso ?? 0,
            ancho: p.foto?.ancho ?? 0,
            alto: p.foto?.alto ?? 0,
            estado: "sincronizada",
          });
          if (error && !esDuplicado(error)) throw error;
        }
      }

      await borrarPendiente(p.id);
      completados += 1;
    } catch (e) {
      await guardarPendiente({
        ...p,
        intentos: p.intentos + 1,
        error: e instanceof Error ? e.message : "Error desconocido",
      });
    }
  }

  return completados;
}
