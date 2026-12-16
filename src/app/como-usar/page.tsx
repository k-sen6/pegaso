import Link from "next/link";
import { ArrowRight, Camera, CircleUserRound, MessageCircle, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Container, Section, SectionHeader } from "@/components/ui/layout";

export const metadata = {
  title: "Cómo usar Pegaso",
  description: "Aprende a activar tu Plan Vendedor, publicar productos y recibir pedidos por WhatsApp.",
};

const PASOS = [
  {
    icon: CircleUserRound,
    titulo: "Crea tu cuenta y activa tu plan",
    texto:
      "Regístrate con tu correo y activa el Plan Vendedor (1500 CUP por 30 días). Completa los datos de tu tienda: nombre, provincia y WhatsApp.",
  },
  {
    icon: Camera,
    titulo: "Publica tus productos",
    texto:
      "Sube una foto, pon nombre, precio y descripción. Tus productos quedan publicados hasta que tú decidas quitarlos.",
  },
  {
    icon: MessageCircle,
    titulo: "Recibe pedidos por WhatsApp",
    texto:
      "El comprador arma su pedido y te lo envía por WhatsApp. Tú confirmas disponibilidad, pago y entrega directamente.",
  },
  {
    icon: WifiOff,
    titulo: "Sigue incluso con poca señal",
    texto:
      "Pegaso es ligera y guarda información en tu dispositivo. Cuando vuelve la conexión, lo pendiente se sincroniza.",
  },
];

const CONSEJOS = [
  "Usa fotos claras y con buena luz: ayudan a que el cliente confíe.",
  "Pon un precio y una descripción corta pero concreta.",
  "Mantén tu WhatsApp y dirección al día en Mi cuenta.",
  "Si un producto ya no está disponible, elimínalo o actualízalo tú mismo.",
];

export default function PaginaComoUsar() {
  return (
    <>
      <Container className="py-10 sm:py-16">
        <p className="text-sm font-medium text-primary">Guía rápida</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
          Cómo usar Pegaso
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
          Pegaso está hecha para que vendas sin complicarte: publicas tu catálogo,
          el cliente te encuentra y te escribe directo por WhatsApp.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/vender">Quiero vender</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/productos">Ver productos</Link>
          </Button>
        </div>
      </Container>

      <Section bordered={false} className="pt-0">
        <SectionHeader
          title="Empieza en 4 pasos"
          description="De la cuenta al primer pedido, sin vueltas."
        />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PASOS.map((paso, i) => {
            const Icono = paso.icon;
            return (
              <div key={paso.titulo} className="rounded-3xl bg-card p-5 shadow-card">
                <div className="flex items-center justify-between gap-3">
                  <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
                    <Icono className="size-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-xs font-medium text-muted-foreground">0{i + 1}</span>
                </div>
                <h2 className="mt-4 text-lg font-semibold tracking-tight">{paso.titulo}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{paso.texto}</p>
              </div>
            );
          })}
        </div>
      </Section>

      <Section>
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <h2 className="text-2xl font-semibold tracking-[-0.03em]">Consejos útiles</h2>
            <ul className="mt-5 grid gap-3">
              {CONSEJOS.map((c) => (
                <li key={c} className="flex items-start gap-3 rounded-2xl bg-surface-2 p-4 text-sm leading-relaxed text-muted-foreground">
                  <ArrowRight className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>

          <aside className="rounded-[2rem] border border-border-subtle bg-card p-6 shadow-card lg:col-span-5">
            <p className="text-sm font-medium text-primary">A tu ritmo</p>
            <h3 className="mt-3 text-xl font-semibold tracking-tight">Tú controlas tu tienda</h3>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Publica cuando quieras, edita precios y fotos, y elimina productos cuando
              ya no los tengas. Nada se borra solo.
            </p>
            <Button asChild className="mt-6 w-full" size="lg">
              <Link href="/vender">Empezar ahora</Link>
            </Button>
          </aside>
        </div>
      </Section>
    </>
  );
}
