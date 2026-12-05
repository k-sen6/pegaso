import type { Metadata } from "next";
import { ProductoEditor } from "@/components/vendor/producto-editor";

export const metadata: Metadata = {
  title: "Nuevo producto",
};

export default function PaginaNuevoProducto() {
  return <ProductoEditor />;
}
