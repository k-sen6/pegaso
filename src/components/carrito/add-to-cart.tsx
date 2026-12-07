"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { carrito } from "@/lib/carrito";
import { vibrar } from "@/lib/haptics";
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
  const [agregado, setAgregado] = useState(false);
  const temporizador = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (temporizador.current !== null) {
        window.clearTimeout(temporizador.current);
      }
    };
  }, []);

  function agregar() {
    const resultado = carrito.agregar(producto, cooperativa, fotoUrl);
    if (resultado !== "ok") return;

    vibrar();
    setAgregado(true);
    if (temporizador.current !== null) {
      window.clearTimeout(temporizador.current);
    }
    temporizador.current = window.setTimeout(() => setAgregado(false), 1400);
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={iconOnly ? "icon" : size}
      onClick={agregar}
      aria-label={
        iconOnly
          ? agregado
            ? `${producto.nombre} añadido al carrito`
            : `Añadir ${producto.nombre} al carrito`
          : undefined
      }
      className={cn("gap-2", className)}
    >
      {agregado ? (
        <Check className="size-4 animate-tap-pop" aria-hidden="true" />
      ) : (
        <ShoppingBag className="size-4" aria-hidden="true" />
      )}
      {iconOnly ? null : agregado ? "Añadido" : label}
    </Button>
  );
}
