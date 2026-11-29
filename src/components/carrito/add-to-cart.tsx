"use client";

import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { carrito } from "@/lib/carrito";
import type { Cooperativa, Producto } from "@/lib/catalogo";
import { cn } from "cn";

export function AddToCart({
  producto,
  cooperativa,
  fotoUrl,
  className,
  variant = "default",
  label = "Añadir al carrito",
  size = "default",
  iconOnly = false,
}: {
  producto: Producto;
  cooperativa: Cooperativa | null;
  fotoUrl?: string | null;
  className?: string;
  variant?: "default" | "outline" | "secondary";
  label?: string;
  size?: "default" | "lg" | "sm";
  iconOnly?: boolean;
}) {
  return (
    <Button
      type="button"
      variant={variant}
      size={iconOnly ? "icon" : size}
      onClick={() => carrito.agregar(producto, cooperativa, fotoUrl)}
      aria-label={iconOnly ? `Añadir ${producto.nombre} al carrito` : undefined}
      className={cn("gap-2", className)}
    >
      <ShoppingBag className="size-4" aria-hidden="true" />
      {iconOnly ? null : label}
    </Button>
  );
}
