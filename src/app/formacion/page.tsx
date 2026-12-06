import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { EmptyState } from "@/components/empty-state";

export const metadata = { title: "Formación" };

export default function PaginaFormacion() {
  return (
    <Container className="max-w-3xl py-8 sm:py-12">
      <div className="max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-[-0.04em] sm:text-3xl">Formación</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Cursos y guías para crear, formalizar y hacer crecer tu negocio. El
          contenido estará disponible próximamente.
        </p>
      </div>

      <EmptyState
        className="mt-8"
        titulo="Aún no hay cursos publicados"
        mensaje="Mientras tanto puedes abrir tu tienda, publicar productos y preparar tu perfil para cuando llegue la primera convocatoria."
        accion={
          <div className="flex flex-wrap justify-center gap-2">
            <Button asChild>
              <Link href="/registro">Crear mi cuenta</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/productos">Ver productos</Link>
            </Button>
          </div>
        }
      />
    </Container>
  );
}
