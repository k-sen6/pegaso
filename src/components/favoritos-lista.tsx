"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/empty-state";
import { ProductCard } from "@/components/product-card";
import { useFavoritosProductos } from "@/lib/catalogo";
import { useFavoritos } from "@/lib/favoritos";

export function FavoritosLista() {
  const ids = useFavoritos();
  const { pagina, cargando } = useFavoritosProductos(ids);
  const guardados = pagina.productos;

  if (cargando && guardados.length === 0) {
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
          cooperativa={pagina.cooperativas.get(producto.vendedor_id) ?? null}
          fotoUrl={pagina.fotosPorProducto.get(producto.id)?.thumb ?? null}
        />
      ))}
    </div>
  );
}
