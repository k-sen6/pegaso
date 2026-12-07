"use client";

import { ShoppingBag } from "lucide-react";
import { carrito, totalesCarrito, useCarrito } from "@/lib/carrito";
import { cn } from "cn";

export function CartButton({ className }: { className?: string }) {
  const { items } = useCarrito();
  const { unidades } = totalesCarrito(items);

  return (
    <button
      type="button"
      onClick={() => carrito.abrir()}
      aria-label={`Abrir carrito${unidades ? `, ${unidades} productos` : ""}`}
      className={cn(
        "relative inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground",
        className
      )}
    >
      <ShoppingBag className="size-5" aria-hidden="true" />
      {unidades > 0 && (
        <span
          key={unidades}
          className="absolute -right-0.5 -top-0.5 grid min-w-5 animate-cart-pop place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-5 text-primary-foreground shadow-card"
        >
          {unidades > 99 ? "99+" : unidades}
        </span>
      )}
    </button>
  );
}
