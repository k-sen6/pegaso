import { Catalogo } from "@/components/catalogo";
import { Container } from "@/components/ui/layout";

export const metadata = { title: "Productos" };

export default function PaginaProductos() {
  return (
    <Container className="py-8 sm:py-12">
      <h1 className="text-2xl font-semibold tracking-[-0.04em] sm:text-3xl">Productos</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
        Explora el catálogo por sector, provincia y precio. Añade varios productos
        y envía un solo pedido por WhatsApp.
      </p>
      <div className="mt-6">
        <Catalogo />
      </div>
    </Container>
  );
}
