import Link from "next/link";
import { Mail } from "lucide-react";
import { Container } from "@/components/ui/layout";

export const metadata = { title: "Contacto" };

export default function PaginaContacto() {
  return (
    <Container className="max-w-2xl py-10 sm:py-16">
      <h1 className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">Contacto</h1>
      <p className="mt-3 text-base leading-relaxed text-muted-foreground">
        ¿Un problema con un pedido, una cuenta o una publicación? Escríbenos.
      </p>

      <div className="mt-8 grid gap-2">
        <a
          href="mailto:hola@pegaso.cu?subject=Soporte%20Pegaso"
          className="flex items-start gap-3 rounded-2xl border border-border/70 bg-card p-5 shadow-card transition-colors hover:text-primary"
        >
          <Mail className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <span>
            <span className="block font-medium">Correo de soporte</span>
            <span className="block text-sm text-muted-foreground">hola@pegaso.cu</span>
          </span>
        </a>

        <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-card">
          <p className="font-medium">Cómo funciona</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Pegaso conecta compradores y vendedores; el pago y la entrega se
            acuerdan directamente con cada vendedor.
          </p>
        </div>
      </div>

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
