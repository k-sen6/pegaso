import { DirectorioVendedores } from "@/components/directorio-vendedores";
import { Container } from "@/components/ui/layout";

export const metadata = { title: "Vendedores" };

export default function PaginaCooperativas() {
  return (
    <Container className="py-10 sm:py-14">
      <h1 className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">Vendedores</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
        Tiendas y negocios que publican en Pegaso, en toda Cuba.
      </p>
      <div className="mt-8">
        <DirectorioVendedores />
      </div>
    </Container>
  );
}
