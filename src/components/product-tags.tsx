import { cn } from "cn";
import type { EtiquetaProducto, TonoEtiqueta } from "@/lib/producto-presentacion";

const TONOS: Record<TonoEtiqueta, string> = {
  primary: "bg-primary text-primary-foreground",
  accent: "bg-accent text-accent-foreground",
  warning: "bg-warning/10 text-warning ring-1 ring-warning/25",
  neutral: "bg-card/90 text-foreground ring-1 ring-border-subtle backdrop-blur-sm",
};

export function ProductTags({
  etiquetas,
  className,
  size = "sm",
}: {
  etiquetas: EtiquetaProducto[];
  className?: string;
  size?: "sm" | "md";
}) {
  if (etiquetas.length === 0) return null;

  return (
    <ul
      aria-label="Etiquetas del producto"
      className={cn("flex flex-wrap items-center gap-1.5", className)}
    >
      {etiquetas.map((etiqueta) => (
        <li
          key={etiqueta.texto}
          className={cn(
            "rounded-full font-semibold leading-none shadow-sm",
            size === "md"
              ? "px-2.5 py-1.5 text-[11px]"
              : "px-2 py-1 text-[10px]",
            TONOS[etiqueta.tono]
          )}
        >
          {etiqueta.texto}
        </li>
      ))}
    </ul>
  );
}
