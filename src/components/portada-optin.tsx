"use client";
/* eslint-disable @next/next/no-img-element */

import { useSyncExternalStore, type CSSProperties } from "react";
import { ui, uiServidor } from "@/store/ui";
import { cn } from "cn";
import { rutaLocal } from "@/lib/base";

/**
 * Portada única de productos.
 * - Normal: foto real AVIF (13 KB promedio) + overlay suave. Sin emoji.
 * - Modo 2G (imagenes=false): gradiente determinista + emoji, 0 bytes de red.
 * El gradiente SIEMPRE va debajo de la imagen: si la foto falla (onError),
 * el fondo continúa visible.
 */
export function PortadaOptin({
  hue,
  nombre,
  priorizar,
  className,
  fotoUrl,
}: {
  temaId: string;
  hue: number;
  nombre: string;
  priorizar?: boolean;
  className?: string;
  grande?: boolean;
  /** Foto subida por el vendedor: si existe, es LA portada. */
  fotoUrl?: string | null;
}) {
  const { imagenes } = useSyncExternalStore(
    ui.suscribir,
    ui.obtener,
    () => uiServidor
  );

  const tono = 74 + (Math.abs(Math.round(hue)) % 5) * 8;
  const fondo: CSSProperties = {
    background: `linear-gradient(145deg, color-mix(in oklab, oklch(0.84 0.045 ${tono}) 72%, var(--color-card)), color-mix(in oklab, oklch(0.52 0.075 ${tono - 10}) 78%, var(--color-card)))`,
  };

  return (
    <div className={cn("relative overflow-hidden group", className)}>
      <span aria-hidden="true" className="absolute inset-0" style={fondo} />
      {imagenes && (
        <>
          <img
            src={fotoUrl ?? rutaLocal("/img/generica.avif")}
            alt={nombre}
            {...(priorizar ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
            decoding="async"
            className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            onError={(e) => e.currentTarget.remove()}
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent"
          />
        </>
      )}
    </div>
  );
}
