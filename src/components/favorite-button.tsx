"use client";

import { Heart } from "lucide-react";
import { cn } from "cn";
import { favoritos, useFavoritos } from "@/lib/favoritos";
import { vibrar } from "@/lib/haptics";

export function FavoriteButton({
  productoId,
  nombre,
  className,
  size = "md",
}: {
  productoId: string;
  nombre: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const ids = useFavoritos();
  const activo = ids.includes(productoId);

  return (
    <button
      type="button"
      aria-label={
        activo
          ? `Quitar ${nombre} de favoritos`
          : `Añadir ${nombre} a favoritos`
      }
      aria-pressed={activo}
      title={activo ? "Quitar de favoritos" : "Añadir a favoritos"}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        favoritos.alternar(productoId);
        vibrar();
      }}
      className={cn(
        "grid shrink-0 place-items-center rounded-full border shadow-card outline-none transition-[transform,background-color,border-color,color] duration-200 focus-visible:ring-3 focus-visible:ring-ring/35 active:scale-90",
        activo
          ? "border-primary/25 bg-primary/10 text-primary"
          : "border-border-subtle bg-card/90 text-muted-foreground hover:border-primary/25 hover:text-foreground supports-[backdrop-filter]:backdrop-blur-md",
        size === "lg"
          ? "size-11"
          : size === "sm"
            ? "size-8"
            : "size-9",
        className
      )}
    >
      <Heart
        className={cn(
          size === "lg" ? "size-5" : size === "sm" ? "size-3.5" : "size-4",
          activo && "animate-tap-pop fill-current"
        )}
        aria-hidden="true"
      />
    </button>
  );
}
