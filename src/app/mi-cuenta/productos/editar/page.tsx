"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleAlert, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  EstadoEditor,
  ProductoEditor,
} from "@/components/vendor/producto-editor";

function EditorConId() {
  const params = useSearchParams();
  const id = params.get("id");

  if (!id) {
    return (
      <EstadoEditor
        icono={<CircleAlert className="size-7" aria-hidden="true" />}
        titulo="Producto no indicado"
        detalle="Abre esta pantalla desde el botón Editar de uno de tus productos."
        acciones={
          <Button asChild size="lg">
            <Link href="/mi-cuenta/productos">Volver a mis productos</Link>
          </Button>
        }
      />
    );
  }

  return <ProductoEditor productoId={id} />;
}

export default function PaginaEditarProducto() {
  return (
    <Suspense
      fallback={
        <EstadoEditor
          icono={<Loader2 className="size-7 animate-spin" aria-hidden="true" />}
          titulo="Cargando producto"
          detalle="Estamos preparando el editor."
        />
      }
    >
      <EditorConId />
    </Suspense>
  );
}
