import { Container } from "@/components/ui/layout";

const VENTAJAS = [
  "Tus productos siguen publicados hasta que tú decidas quitarlos.",
  "Rápida y ligera, pensada para conexiones lentas.",
  "Pedidos directos por WhatsApp, sin intermediarios.",
  "Funciona sin conexión y sincroniza al volver la señal.",
];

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
    <Container className="grid gap-8 py-8 sm:py-12 lg:grid-cols-12 lg:items-start lg:gap-14">
      <div className="lg:col-span-7">
        <div className="mx-auto w-full max-w-xl">
          <h1 className="text-2xl font-semibold tracking-[-0.04em] sm:text-3xl">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>

          <ul className="mt-6 grid gap-2 sm:grid-cols-2" aria-label="Ventajas de Pegaso">
            {VENTAJAS.map((v) => (
              <li
                key={v}
                className="flex items-start gap-2 rounded-2xl bg-surface-2 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground"
              >
                <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                  ✓
                </span>
                <span>{v}</span>
              </li>
            ))}
          </ul>

          <div className="mt-6 rounded-3xl bg-card p-5 shadow-premium sm:p-8">{children}</div>
          {footer && <div className="mt-6 text-sm text-muted-foreground">{footer}</div>}
        </div>
      </div>

      <aside className="hidden overflow-hidden rounded-[2rem] bg-primary p-9 text-primary-foreground shadow-premium lg:col-span-5 lg:block">
        <p className="text-sm font-medium opacity-80">Pegaso</p>
        <p className="mt-6 text-2xl font-semibold leading-snug tracking-[-0.03em]">
          Tu tienda, tus precios y tus pedidos en un solo lugar.
        </p>
        <div className="mt-8 grid gap-4 border-t border-primary-foreground/20 pt-6 text-sm opacity-90">
          {VENTAJAS.map((v) => (
            <p key={v}>{v}</p>
          ))}
        </div>
      </aside>
    </Container>
  );
}
