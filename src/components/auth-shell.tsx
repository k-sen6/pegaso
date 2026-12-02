import { Container } from "@/components/ui/layout";

export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <Container className="grid gap-10 py-10 sm:py-14 lg:grid-cols-12 lg:items-start lg:gap-14">
      <div className="lg:col-span-7">
        <div className="mx-auto w-full max-w-xl">
          <h1 className="text-3xl font-semibold tracking-[-0.035em] sm:text-4xl">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {description}
          </p>
          <div className="mt-8 rounded-3xl border border-border/70 bg-card p-5 shadow-premium sm:p-8">{children}</div>
          {footer && <div className="mt-6 text-sm text-muted-foreground">{footer}</div>}
        </div>
      </div>

      <aside className="hidden overflow-hidden rounded-[2.5rem] bg-primary p-9 text-primary-foreground shadow-premium lg:col-span-5 lg:block">
        <p className="text-sm font-medium opacity-80">Pegaso</p>
        <p className="mt-6 text-2xl font-semibold leading-snug tracking-[-0.03em]">
          Tu tienda, tus precios y tus pedidos en un solo lugar.
        </p>
        <div className="mt-8 grid gap-4 border-t border-primary-foreground/20 pt-6 text-sm opacity-90">
          <p>Publica productos con foto y precio en minutos.</p>
          <p>Recibe pedidos por WhatsApp, sin comisiones.</p>
          <p>Funciona sin conexión y sincroniza cuando vuelve la señal.</p>
        </div>
      </aside>
    </Container>
  );
}
