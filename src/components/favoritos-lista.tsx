"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { ProductCard } from "@/components/product-card";
import { useCatalogoVivo } from "@/lib/catalogo";
import { useFavoritos } from "@/lib/favoritos";

export function FavoritosLista() {
  const ids = useFavoritos();
  const { productos, cooperativas, fotosPorProducto, vivo } = useCatalogoVivo();
  const guardados = ids.flatMap((id) => {
    const producto = productos.find((actual) => actual.id === id);
    return producto ? [producto] : [];
  });

  if (!vivo && guardados.length === 0) {
    return (
      <div className="grid grid-cols-2 gap-4">
        {[0, 1].map((i) => (
          <div key={i} className="aspect-[4/5] animate-pulse rounded-[1.55rem] bg-muted" />
        ))}
      </div>
    );
  }

  if (guardados.length === 0) {
    return (
      <EmptyState
        titulo="Todavía no guardaste favoritos"
        mensaje="Toca el corazón de un producto para encontrarlo aquí cuando vuelvas."
        accion={
          <Button asChild variant="outline">
            <Link href="/productos">
              <Heart className="size-4" aria-hidden="true" />
              Explorar productos
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-6 md:grid-cols-3">
      {guardados.map((producto) => (
        <ProductCard
          key={producto.id}
          producto={producto}
          cooperativa={cooperativas.get(producto.vendedor_id) ?? null}
          fotoUrl={fotosPorProducto.get(producto.id)?.thumb ?? null}
        />
      ))}
    </div>
  );
}
