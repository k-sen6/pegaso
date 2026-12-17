import Link from "next/link";

/** Hash del build (lo inyecta el workflow de Pages; local = "dev"). */
const BUILD = (process.env.NEXT_PUBLIC_BUILD ?? "dev").slice(0, 7);

const ENLACES = [
  { href: "/productos", label: "Productos" },
  { href: "/vendedores", label: "Vendedores" },
  { href: "/como-usar", label: "Cómo usar" },
  { href: "/formacion", label: "Formación" },
  { href: "/financiamiento", label: "Financiamiento" },
  { href: "/offline", label: "Modo sin conexión" },
];

export function Footer() {
  return (
    <footer className="mt-12 rounded-t-[2rem] border-t border-border-subtle bg-card">
      <div className="footer-safe mx-auto grid max-w-[1200px] gap-10 px-4 pt-12 text-sm sm:px-6 md:grid-cols-12 lg:px-8">
        <div className="md:col-span-5">
          <p className="text-base font-semibold tracking-tight">Pegaso</p>
          <p className="mt-2 max-w-sm leading-relaxed text-muted-foreground">
            Compra en tiendas locales, guarda tus favoritos y, si vendes,
            publica tu catálogo para recibir pedidos por WhatsApp.
          </p>
          <p className="mt-5 text-xs text-muted-foreground">
            © 2026 Pegaso · build {BUILD}
          </p>
        </div>

        <nav aria-label="Enlaces del sitio" className="grid content-start gap-2.5 md:col-span-3">
          <p className="font-medium">Sitio</p>
          {ENLACES.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="text-muted-foreground md:col-span-4">
          <p className="font-medium text-foreground">Marco legal</p>
          <p className="mt-2 leading-relaxed">
            Operamos bajo el Decreto-Ley 89/2024 de cooperativas no agropecuarias
            y el programa NAE (UE / PNUD / MEP).
          </p>
          <p className="mt-4 text-xs">
            <a href="mailto:solicitudes.pegaso@gmail.com" className="hover:text-foreground">
              solicitudes.pegaso@gmail.com
            </a>
            <span className="mx-2">/</span>
            Soporte offline en la app instalada
          </p>
          <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs">
            <Link href="/terminos" className="hover:text-foreground">
              Términos
            </Link>
            <Link href="/privacidad" className="hover:text-foreground">
              Privacidad
            </Link>
            <Link href="/contacto" className="hover:text-foreground">
              Contacto
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
