import { FavoritosLista } from "@/components/favoritos-lista";
import { SesionPanel } from "@/components/sesion-panel";
import { PerfilTienda } from "@/components/vendor/perfil-tienda";
import PanelProductosVendedor from "@/components/vendor/panel-productos";
import { Container } from "@/components/ui/layout";

export const metadata = { title: "Mi cuenta" };

export default function PaginaMiCuenta() {
  return (
    <Container className="max-w-3xl py-8 sm:py-12">
      <h1 className="text-2xl font-semibold tracking-[-0.04em] sm:text-3xl">Mi cuenta</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Perfil de tu tienda y productos publicados.
      </p>

      <SesionPanel />

      <section className="mt-10 border-t border-border-subtle pt-8" aria-labelledby="favoritos">
        <h2 id="favoritos" className="scroll-mt-28 text-xl font-semibold tracking-tight">
          Favoritos
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Productos que guardaste en este dispositivo.
        </p>
        <div className="mt-5">
          <FavoritosLista />
        </div>
      </section>

      <section className="mt-10 border-t border-border-subtle pt-8" aria-labelledby="perfil">
        <h2 id="perfil" className="scroll-mt-28 text-xl font-semibold tracking-tight">
          Perfil de la tienda
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Estos datos aparecen en tu tienda y en el mensaje de WhatsApp.
        </p>
        <div className="mt-5">
          <PerfilTienda />
        </div>
      </section>

      <section className="mt-12 border-t border-border-subtle pt-8" aria-labelledby="productos">
        <h2 id="productos" className="scroll-mt-28 text-xl font-semibold tracking-tight">
          Mis productos
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Sube productos con imagen, precio y descripción. Se guardan en tu
          catálogo y se ven en la tienda.
        </p>
        <div className="mt-5">
          <PanelProductosVendedor mostrarTitulo={false} />
        </div>
      </section>
    </Container>
  );
}
