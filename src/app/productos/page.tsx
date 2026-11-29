import { Catalogo } from "@/components/catalogo";
import { Container } from "@/components/ui/layout";

export const metadata = { title: "Productos" };

export default function PaginaProductos() {
  return (
    <Container className="py-10 sm:py-14">
      <h1 className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">Productos</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
        Explora el catálogo por sector, provincia y precio. Añade varios productos
        y envía un solo pedido por WhatsApp.
      </p>
      <div className="mt-8">
        <Catalogo />
      </div>
    </Container>
  );
}
