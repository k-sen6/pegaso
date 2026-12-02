import Link from "next/link";
import { Button } from "@/components/ui/button";
import { BadgeCheck } from "lucide-react";
import { Container } from "@/components/ui/layout";

export const metadata = { title: "Financiamiento" };

const CRITERIOS = [
  "Estar legalizada o en proceso como vendedor o trabajador por cuenta propia (NAE).",
  "Sectores priorizados: agroalimentario, energías renovables, TIC e industrias creativas.",
  "Participación destacada de mujeres y jóvenes en la dirección del proyecto.",
  "Dos o más trabajadores asociados, o un plan claro de incorporación.",
];

export default function PaginaFinanciamiento() {
  return (
    <Container className="py-10 sm:py-16">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-7">
          <h1 className="text-3xl font-semibold leading-tight tracking-[-0.04em] sm:text-5xl">
            Financiamiento internacional para tu iniciativa
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground">
            El programa <strong className="text-foreground">NAE (Nuevos Actores Económicos)</strong>
            , financiado por la Unión Europea e implementado por el PNUD, la
            Cooperación Francesa y el MEP, entrega hasta{" "}
            <strong className="text-foreground">40 000 USD por iniciativa</strong> a
            proyectos priorizados.
          </p>

          <h2 className="mt-10 text-xl font-semibold tracking-tight">¿Quién puede aplicar?</h2>
          <ul className="mt-4 grid gap-2">
            {CRITERIOS.map((c) => (
              <li key={c} className="flex items-start gap-3 rounded-2xl border border-border/70 bg-card p-4 text-sm leading-relaxed text-muted-foreground shadow-card">
                <BadgeCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                {c}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/registro">Evaluar mi elegibilidad</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/formacion">Preparar con un curso</Link>
            </Button>
          </div>
        </div>

        <aside className="rounded-[2.5rem] bg-primary p-8 text-primary-foreground shadow-premium lg:col-span-5">
          <p className="text-sm font-medium opacity-80">NAE</p>
          <p className="mt-4 font-mono text-4xl font-semibold">40 000 USD</p>
          <p className="mt-1 text-sm opacity-80">máximo por iniciativa</p>
          <div className="mt-8 grid gap-3 border-t border-primary-foreground/20 pt-6 text-sm leading-relaxed opacity-90">
            <p>Convocatorias por sector y territorio.</p>
            <p>Preparación documental y acompañamiento.</p>
            <p>Sin intermediarios ni pagos por aplicar.</p>
          </div>
        </aside>
      </div>
    </Container>
  );
}
