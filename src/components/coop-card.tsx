import Link from "next/link";
import { BadgeCheck, ChevronRight, MapPin } from "lucide-react";
import type { Cooperativa } from "@/lib/catalogo";
import { cn } from "cn";

const VERIFICACION_UI: Record<
  Cooperativa["verificacion"],
  { texto: string; clase: string }
> = {
  verificado: {
    texto: "Verificado",
    clase: "border-success/40 text-success bg-success/10",
  },
  pendiente: {
    texto: "En revisión",
    clase: "border-warning/40 text-warning bg-warning/10",
  },
  rechazado: {
    texto: "Rechazado",
    clase: "border-destructive/40 text-destructive bg-destructive/10",
  },
};

export function VerificacionBadge({
  verificacion,
  className,
}: {
  verificacion: Cooperativa["verificacion"];
  className?: string;
}) {
  if (verificacion !== "verificado") return null;
  const ui = VERIFICACION_UI[verificacion];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium",
        ui.clase,
        className
      )}
    >
      <BadgeCheck className="size-3" aria-hidden="true" />
      {ui.texto}
    </span>
  );
}

export function CoopCard({ cooperativa }: { cooperativa: Cooperativa }) {
  return (
    <Link
      href={`/vendedor?slug=${cooperativa.slug}`}
      className="group flex items-center gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-premium"
    >
      <span
        aria-hidden="true"
        className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-lg font-semibold text-accent-foreground"
      >
        {cooperativa.nombre.charAt(0)}
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-medium">{cooperativa.nombre}</span>
          <VerificacionBadge verificacion={cooperativa.verificacion} />
        </span>
        <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="size-3 shrink-0" aria-hidden="true" />
          {etiquetaSector(cooperativa.sector)}, {cooperativa.municipio}, {cooperativa.provincia}
        </span>
        <span className="mt-1 line-clamp-1 text-sm text-muted-foreground">
          {cooperativa.descripcion}
        </span>
      </span>

      <span className="hidden shrink-0 text-right text-xs text-muted-foreground sm:block">
        {cooperativa.productosCount ?? 0} productos
      </span>
      <ChevronRight
        className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  );
}

function etiquetaSector(sector: string): string {
  const mapa: Record<string, string> = {
    agroalimentario: "Agroalimentario",
    textil: "Textil",
    artesania: "Artesanía",
    servicios: "Servicios",
    tic: "TIC",
  };
  return mapa[sector] ?? sector;
}
