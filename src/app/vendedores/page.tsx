import { DirectorioVendedores } from "@/components/directorio-vendedores";
import { Container } from "@/components/ui/layout";

export const metadata = { title: "Vendedores" };

export default function PaginaCooperativas() {
  return (
    <Container className="py-8 sm:py-12">
      <h1 className="text-2xl font-semibold tracking-[-0.04em] sm:text-3xl">Vendedores</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
        Tiendas y negocios que publican en Pegaso, en toda Cuba.
      </p>
      <div className="mt-6">
        <DirectorioVendedores />
      </div>
    </Container>
  );
}
