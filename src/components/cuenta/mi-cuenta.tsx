"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CircleAlert,
  CircleCheckBig,
  Loader2,
  LogOut,
  ShieldCheck,
  Store,
  Trash2,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Container } from "@/components/ui/layout";
import { FavoritosLista } from "@/components/favoritos-lista";
import { SesionPanel } from "@/components/sesion-panel";
import { PerfilTienda } from "@/components/vendor/perfil-tienda";
import PanelProductosVendedor from "@/components/vendor/panel-productos";
import { cerrarSesion, eliminarCuenta } from "@/lib/auth";
import {
  CORREO_PAGOS,
  PRECIO_PLAN_CUP,
  actualizarPerfilCuenta,
  fechaCorta,
  useEstadoCuenta,
  type PerfilCuenta,
} from "@/lib/cuenta";

function PerfilCuentaForm({
  userId,
  email,
  perfil,
  onGuardado,
}: {
  userId: string;
  email: string;
  perfil: PerfilCuenta | null;
  onGuardado: () => Promise<void>;
}) {
  const [nombre, setNombre] = useState(perfil?.nombre ?? "");
  const [telefono, setTelefono] = useState(perfil?.telefono ?? "");
  const [guardando, setGuardando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setNombre(perfil?.nombre ?? "");
    setTelefono(perfil?.telefono ?? "");
  }, [perfil]);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setGuardando(true);
    setError(null);
    setMensaje(null);
    try {
      await actualizarPerfilCuenta(userId, { nombre, telefono });
      await onGuardado();
      setMensaje("Datos de cuenta guardados.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar.");
    } finally {
      setGuardando(false);
    }
  }

  async function borrar() {
    const ok = confirm(
      "¿Eliminar tu cuenta, tus productos y tus pagos? Esta acción no se puede deshacer."
    );
    if (!ok) return;
    setBorrando(true);
    setError(null);
    try {
      await eliminarCuenta();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar la cuenta.");
      setBorrando(false);
    }
  }

  return (
    <section className="rounded-3xl bg-card p-5 shadow-card sm:p-6">
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
          <UserRound className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-semibold">Datos de tu cuenta</h2>
          <p className="text-sm text-muted-foreground">{email}</p>
        </div>
      </div>

      <form onSubmit={guardar} className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2 text-sm">
          <span className="font-medium">Nombre</span>
          <Input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Cómo te llamas"
            autoComplete="name"
          />
        </label>
        <label className="grid gap-2 text-sm">
          <span className="font-medium">Teléfono (opcional)</span>
          <Input
            type="tel"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            placeholder="+53 5 123 4567"
            autoComplete="tel"
            inputMode="tel"
          />
        </label>
        {mensaje && (
          <p className="rounded-xl bg-success/10 px-4 py-3 text-sm text-success sm:col-span-2">
            {mensaje}
          </p>
        )}
        {error && (
          <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive sm:col-span-2" role="alert">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <Button type="submit" disabled={guardando}>
            {guardando && (
              <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
            )}
            Guardar cambios
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => void cerrarSesion()}
          >
            <LogOut className="mr-2 size-4" aria-hidden="true" />
            Cerrar sesión
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="ml-auto text-destructive"
            onClick={() => void borrar()}
            disabled={borrando}
          >
            {borrando ? (
              <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="mr-2 size-4" aria-hidden="true" />
            )}
            Eliminar mi cuenta
          </Button>
        </div>
      </form>
    </section>
  );
}

function TarjetaPlan({ cuenta }: { cuenta: ReturnType<typeof useEstadoCuenta> }) {
  const pago = cuenta.ultimoPago;
  const pendiente = pago?.estado === "pendiente";
  const rechazado = pago?.estado === "rechazado";

  if (cuenta.planActivo) {
    return (
      <section className="rounded-3xl bg-primary p-5 text-primary-foreground shadow-premium sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-2xl bg-primary-foreground/15">
              <Store className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold">Plan Vendedor activo</p>
              <p className="text-sm opacity-80">
                Vence el {fechaCorta(cuenta.venceEn)} ·{" "}
                {cuenta.diasRestantes ?? 0} días restantes
              </p>
            </div>
          </div>
          <Button asChild size="sm" variant="secondary">
            <Link href="/vender">Renovar</Link>
          </Button>
        </div>
        {pendiente && (
          <p className="mt-4 rounded-2xl bg-primary-foreground/10 px-4 py-3 text-sm">
            Tienes una renovación en revisión.
          </p>
        )}
      </section>
    );
  }

  if (pendiente) {
    return (
      <section className="rounded-3xl bg-warning/10 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <CircleAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
          <div>
            <h2 className="font-semibold">Solicitud en revisión</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Recibimos tu pago de {pago?.monto_cup ?? PRECIO_PLAN_CUP} CUP el{" "}
              {fechaCorta(pago?.creado_en ?? null)}. Revisaremos la referencia o
              el comprobante y activaremos tu tienda.
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              ¿Dudas? Escribe a{" "}
              <a className="font-medium text-primary underline" href={`mailto:${CORREO_PAGOS}`}>
                {CORREO_PAGOS}
              </a>
              .
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (rechazado) {
    return (
      <section className="rounded-3xl bg-destructive/10 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
          <div>
            <h2 className="font-semibold">Pago rechazado</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {pago?.nota_admin ||
                "No pudimos verificar tu pago. Revisa los datos y envía uno nuevo."}
            </p>
            <Button asChild size="sm" className="mt-4">
              <Link href="/vender">Enviar nuevo pago</Link>
            </Button>
          </div>
        </div>
      </section>
    );
  }

  const vencido = cuenta.tienda?.verificacion === "verificado";

  return (
    <section className="rounded-3xl bg-surface-2 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-card text-primary shadow-card">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-semibold">
              {vencido ? "Tu Plan Vendedor venció" : "¿Quieres vender en Pegaso?"}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {vencido
                ? "Tu tienda está oculta y no puedes editar productos. Tus datos se conservan: renueva para reactivarla."
                : `Activa tu tienda por ${PRECIO_PLAN_CUP} CUP al mes y empieza a publicar productos.`}
            </p>
          </div>
        </div>
        <Button asChild>
          <Link href="/vender">
            {vencido ? "Renovar plan" : "Ver Plan Vendedor"}
            <ArrowRight className="ml-1 size-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </section>
  );
}

export function MiCuenta() {
  const cuenta = useEstadoCuenta();

  if (cuenta.cargando) {
    return (
      <Container className="max-w-3xl py-8 sm:py-12">
        <div className="h-8 w-44 animate-pulse rounded-lg bg-surface-2" />
        <div className="mt-6 h-44 animate-pulse rounded-3xl bg-surface-2" />
      </Container>
    );
  }

  return (
    <Container className="max-w-3xl py-8 sm:py-12">
      <h1 className="text-2xl font-semibold tracking-[-0.04em] sm:text-3xl">Mi cuenta</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Tus favoritos, tus datos y, si vendes, tu tienda y productos.
      </p>

      <SesionPanel />

      {cuenta.session && (
        <div className="mt-8 grid gap-6">
          <PerfilCuentaForm
            userId={cuenta.session.user.id}
            email={cuenta.session.user.email ?? ""}
            perfil={cuenta.perfil}
            onGuardado={cuenta.recargar}
          />

          <TarjetaPlan cuenta={cuenta} />

          {cuenta.esAdmin && (
            <Button asChild variant="outline" className="justify-between">
              <Link href="/admin">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="size-4" aria-hidden="true" />
                  Panel de administración
                </span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          )}
        </div>
      )}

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

      {cuenta.session && cuenta.planActivo && (
        <>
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
        </>
      )}

      {cuenta.session && !cuenta.planActivo && (
        <div className="mt-8 flex items-start gap-2 rounded-2xl bg-surface-2 p-4 text-sm text-muted-foreground">
          <CircleCheckBig className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <p>
            Para publicar o editar productos necesitas un Plan Vendedor activo.
            Tus favoritos y tu cuenta siguen disponibles.
          </p>
        </div>
      )}
    </Container>
  );
}
