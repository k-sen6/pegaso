"use client";

import { supabase, supabasePublico } from "@/lib/supabase";

export interface Resena {
  id: string;
  producto_id: string;
  usuario_id: string;
  calificacion: number;
  creado_en: string;
  actualizado_en: string;
}

export function resumenResenas(resenas: Resena[]): {
  promedio: number | null;
  count: number;
} {
  if (resenas.length === 0) return { promedio: null, count: 0 };
  const suma = resenas.reduce((acc, r) => acc + Number(r.calificacion), 0);
  return {
    promedio: Math.round((suma / resenas.length) * 10) / 10,
    count: resenas.length,
  };
}

export async function listarResenas(productoId: string): Promise<Resena[]> {
  if (!supabasePublico) throw new Error("Backend no disponible.");
  const { data, error } = await supabasePublico
    .from("resenas")
    .select("id, producto_id, usuario_id, calificacion, creado_en, actualizado_en")
    .eq("producto_id", productoId)
    .order("creado_en", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Resena[];
}

export async function guardarResena(
  productoId: string,
  usuarioId: string,
  calificacion: number
): Promise<void> {
  if (!supabase) throw new Error("Backend no disponible.");
  const { error } = await supabase.from("resenas").upsert(
    {
      producto_id: productoId,
      usuario_id: usuarioId,
      calificacion,
    },
    { onConflict: "producto_id,usuario_id" }
  );
  if (error) throw error;
}
