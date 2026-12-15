import Link from "next/link";
import { Mail } from "lucide-react";
import { Container } from "@/components/ui/layout";
import { ContactoForm } from "@/app/contacto/contacto-form";

export const metadata = { title: "Contacto" };

export default function PaginaContacto() {
  return (
    <Container className="max-w-2xl py-10 sm:py-16">
      <h1 className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">
        Abre tu tienda en Pegaso
      </h1>
      <p className="mt-3 text-base leading-relaxed text-muted-foreground">
        Cuéntanos qué vendes y te ayudamos a crear tu cuenta de vendedor. También
        puedes escribirnos si tienes un problema con un pedido o tu publicación.
      </p>

      <ContactoForm />

      <a
        href="mailto:solicitudes.pegaso@gmail.com?subject=Solicitud%20de%20cuenta%20Pegaso"
        className="mt-4 flex items-start gap-3 rounded-2xl bg-surface-2 p-5 transition-colors hover:text-primary"
      >
        <Mail className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        <span>
          <span className="block font-medium">Correo directo</span>
          <span className="block text-sm text-muted-foreground">
            solicitudes.pegaso@gmail.com
          </span>
        </span>
      </a>

      <p className="mt-8 text-sm text-muted-foreground">
        Antes de escribir, revisa los{" "}
        <Link href="/terminos" className="text-primary underline-offset-4 hover:underline">
          términos
        </Link>{" "}
        y la{" "}
        <Link href="/privacidad" className="text-primary underline-offset-4 hover:underline">
          política de privacidad
        </Link>
        .
      </p>
    </Container>
  );
}
