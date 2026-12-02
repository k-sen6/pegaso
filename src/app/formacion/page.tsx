import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";

export const metadata = { title: "Formación" };

export default function PaginaFormacion() {
  return (
    <Container className="py-10 sm:py-16">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">Formación</h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          Cursos y guías para crear, formalizar y hacer crecer tu negocio. El
          contenido estará disponible próximamente.
        </p>
      </div>

      <div className="mt-10 rounded-3xl border border-dashed border-border/80 bg-muted/20 p-8 sm:p-12">
        <p className="text-lg font-medium">Aún no hay cursos publicados</p>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
          Mientras tanto puedes abrir tu tienda, publicar productos y preparar tu
          perfil para cuando llegue la primera convocatoria.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/registro">Crear mi cuenta</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/productos">Ver productos</Link>
          </Button>
        </div>
      </div>
    </Container>
  );
}
