"use client";

import { ProductCard } from "@/components/product-card";
import { useDestacados } from "@/lib/catalogo";

export function DestacadosVivos() {
  const { pagina } = useDestacados(8);

  return (
    <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
      {pagina.productos.map((producto) => (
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
