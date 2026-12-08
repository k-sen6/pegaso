export const NAVEGACION = [
  { href: "/", label: "Inicio" },
  { href: "/productos", label: "Productos" },
  { href: "/vendedores", label: "Vendedores" },
  { href: "/como-usar", label: "Cómo usar" },
  { href: "/formacion", label: "Formación" },
  { href: "/financiamiento", label: "Financiamiento" },
] as const;

export function esRutaActiva(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}
