import Link from "next/link";
import { Download } from "lucide-react";
import { Logo } from "@/components/logo";
import { Container } from "@/components/ui/layout";

export const metadata = {
  title: "Descargar para Android",
  description:
    "Instala Pegaso en tu Android: catálogo local, modo sin conexión y publicación de productos pensada para redes lentas.",
};

const ENLACE = "https://github.com/k-sen6/pegaso/releases/latest/download/pegaso.apk";

const BENEFICIOS = [
  ["Abre al instante", "El catálogo vive en tu teléfono; la red solo lo actualiza."],
  ["Funciona sin datos", "Navega y comparte productos aunque se caiga la señal."],
  ["Se siente nativa", "Pantalla completa, gestos, botón atrás y compartir."],
];

export default function DescargarPage() {
  return (
    <Container className="py-10 sm:py-16">
      <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-14">
        <div className="lg:col-span-7">
          <Logo />
          <h1 className="mt-8 text-4xl font-semibold leading-[1.05] tracking-[-0.045em] sm:text-5xl">
            Pegaso para Android
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
            La versión instalable: más rápida, con catálogo guardado y pensada
            para conexiones lentas. Sin tiendas ni intermediarios.
          </p>

          <a href={ENLACE} className="btn-premium mt-7 w-full gap-2 sm:w-auto" aria-label="Descargar Pegaso APK">
            <Download className="size-5" aria-hidden="true" />
            Descargar APK
          </a>
          <p className="mt-2 text-xs text-muted-foreground">
            Android 7 o superior · APK firmada · se actualiza desde Ajustes
          </p>

          <div className="mt-10 grid gap-2">
            {BENEFICIOS.map(([titulo, texto]) => (
              <div key={titulo} className="grid gap-1 rounded-2xl border border-border/70 bg-card p-4 shadow-card sm:grid-cols-3 sm:gap-4">
                <p className="font-medium">{titulo}</p>
                <p className="text-sm leading-relaxed text-muted-foreground sm:col-span-2">{texto}</p>
              </div>
            ))}
          </div>
        </div>

        <aside className="rounded-[2.5rem] bg-primary p-8 text-primary-foreground shadow-premium lg:col-span-5">
          <h2 className="text-xl font-semibold tracking-tight">Cómo instalar</h2>
          <ol className="mt-5 grid gap-4 text-sm leading-relaxed opacity-90">
            <li className="flex gap-3">
              <span className="font-mono opacity-60">1</span>
              Pulsa “Descargar APK”.
            </li>
            <li className="flex gap-3">
              <span className="font-mono opacity-60">2</span>
              Abre el archivo y permite instalar apps de esta fuente.
            </li>
            <li className="flex gap-3">
              <span className="font-mono opacity-60">3</span>
              Instala, entra y publica tu primer producto.
            </li>
          </ol>
          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 border-t border-primary-foreground/20 pt-5 text-sm">
            <Link href="/" className="underline-offset-4 hover:underline">
              Seguir en la web
            </Link>
            <Link href="/terminos" className="opacity-80 hover:opacity-100">
              Términos
            </Link>
            <Link href="/privacidad" className="opacity-80 hover:opacity-100">
              Privacidad
            </Link>
          </div>
        </aside>
      </div>
    </Container>
  );
}
