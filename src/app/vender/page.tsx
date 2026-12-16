"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  CircleAlert,
  Loader2,
  ShieldCheck,
  Store,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Container } from "@/components/ui/layout";
import { supabase } from "@/lib/supabase";
import {
  CORREO_PAGOS,
  DIAS_PLAN,
  PRECIO_PLAN_CUP,
  crearPagoPlan,
  fechaCorta,
  guardarTiendaSolicitud,
  useEstadoCuenta,
  type DatosTiendaSolicitud,
  type PagoPlan,
} from "@/lib/cuenta";
import { PROVINCIAS, SECTORES } from "@/lib/perfil-opciones";
import { telefonoValido } from "@/lib/whatsapp";
import {
  MAX_COMPROBANTE_BYTES,
  subirComprobante,
} from "@/lib/subida";

const TIENDA_VACIA: DatosTiendaSolicitud = {
  nombre: "",
  sector: "agroalimentario",
  provincia: "La Habana",
  municipio: "",
  descripcion: "",
  telefono: "",
  direccion: "",
  lat: null,
  lng: null,
};

const BENEFICIOS = [
  "Tienda pública en el catálogo y en el directorio de vendedores.",
  "Publica y edita productos durante 30 días.",
  "Recibe pedidos directos por WhatsApp, sin comisiones.",
  "Tus datos se conservan; puedes renovar cuando quieras.",
];

function EstadoPago({ pago }: { pago: PagoPlan }) {
  const color =
    pago.estado === "aprobado"
      ? "bg-success/10 text-success"
      : pago.estado === "rechazado"
        ? "bg-destructive/10 text-destructive"
        : "bg-warning/10 text-warning";
  const etiqueta =
    pago.estado === "aprobado"
      ? "Aprobado"
      : pago.estado === "rechazado"
        ? "Rechazado"
        : "En revisión";
  return (
    <div className="rounded-2xl bg-surface-2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">Último pago</p>
        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${color}`}>
          {etiqueta}
        </span>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {fechaCorta(pago.creado_en)} · {pago.monto_cup} CUP
        {pago.referencia ? ` · Ref. ${pago.referencia}` : ""}
      </p>
      {pago.estado === "rechazado" && pago.nota_admin && (
        <p className="mt-2 rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {pago.nota_admin}
        </p>
      )}
      {pago.estado === "pendiente" && (
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Estamos revisando tu pago. Si tienes dudas, escribe a{" "}
          <a className="font-medium text-primary underline" href={`mailto:${CORREO_PAGOS}`}>
            {CORREO_PAGOS}
          </a>
          .
        </p>
      )}
    </div>
  );
}

export default function PaginaVender() {
  const cuenta = useEstadoCuenta();
  const [tienda, setTienda] = useState<DatosTiendaSolicitud>(TIENDA_VACIA);
  const [referencia, setReferencia] = useState("");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const archivoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!cuenta.tienda) return;
    setTienda({
      nombre: cuenta.tienda.nombre ?? "",
      sector: cuenta.tienda.sector ?? "agroalimentario",
      provincia: cuenta.tienda.provincia ?? "La Habana",
      municipio: cuenta.tienda.municipio ?? "",
      descripcion: cuenta.tienda.descripcion ?? "",
      telefono: cuenta.tienda.telefono ?? "",
      direccion: cuenta.tienda.direccion ?? "",
      lat: cuenta.tienda.lat ?? null,
      lng: cuenta.tienda.lng ?? null,
    });
  }, [cuenta.tienda]);

  if (cuenta.cargando) {
    return (
      <Container className="max-w-3xl py-10">
        <div className="h-8 w-52 animate-pulse rounded-lg bg-surface-2" />
        <div className="mt-6 h-44 animate-pulse rounded-3xl bg-surface-2" />
      </Container>
    );
  }

  if (!cuenta.session) {
    return (
      <Container className="max-w-3xl py-8 sm:py-12">
        <p className="text-sm font-medium text-primary">Plan Vendedor</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em]">
          Vende en Pegaso por {PRECIO_PLAN_CUP} CUP al mes
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Crea una cuenta, activa tu tienda y publica tus productos. Los
          compradores te escriben directo por WhatsApp.
        </p>
        <PlanBeneficios />
        <div className="mt-6 flex flex-wrap gap-2">
          <Button asChild size="lg">
            <Link href="/entrar">Entrar</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/registro">Crear cuenta</Link>
          </Button>
        </div>
      </Container>
    );
  }

  const pagoPendiente = cuenta.ultimoPago?.estado === "pendiente";
  const mostrarTienda =
    !cuenta.planActivo &&
    !pagoPendiente &&
    (!cuenta.tienda || cuenta.tienda.verificacion !== "verificado");
  const tiendaVencida =
    !cuenta.planActivo && cuenta.tienda?.verificacion === "verificado";
  const puedeEnviar = !pagoPendiente;

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setAviso(null);
    const sb = supabase;
    const user = cuenta.session?.user;
    if (!sb || !user) {
      setError("Inicia sesión para solicitar el plan.");
      return;
    }
    if (!cuenta.planActivo && !pagoPendiente) {
      if (mostrarTienda) {
        if (!tienda.nombre.trim() || !tienda.municipio.trim()) {
          setError("Completa el nombre de la tienda y el municipio.");
          return;
        }
        if (!telefonoValido(tienda.telefono)) {
          setError("Escribe un WhatsApp válido (8 dígitos, ej. 5 123 4567).");
          return;
        }
        if (!tienda.direccion.trim()) {
          setError("Añade una dirección de recogida.");
          return;
        }
      }
      if (!referencia.trim() && !archivo) {
        setError("Añade la referencia del pago o sube el comprobante.");
        return;
      }
    } else if (!referencia.trim() && !archivo) {
      setError("Añade la referencia del pago o sube el comprobante.");
      return;
    }
    if (archivo && archivo.size > MAX_COMPROBANTE_BYTES) {
      setError("El comprobante no puede superar 2 MB.");
      return;
    }

    setEnviando(true);
    let rutaComprobante: string | null = null;
    try {
      if (archivo) {
        rutaComprobante = await subirComprobante(sb, user.id, archivo);
      }
      if (!cuenta.planActivo && !pagoPendiente && mostrarTienda) {
        await guardarTiendaSolicitud(user.id, tienda);
      }
      await crearPagoPlan(user.id, {
        referencia,
        comprobante_url: rutaComprobante,
      });
      setReferencia("");
      setArchivo(null);
      if (archivoRef.current) archivoRef.current.value = "";
      await cuenta.recargar();
      setAviso(
        "Solicitud enviada. Revisaremos tu pago y te avisaremos por correo. Al aprobarse, tu tienda aparecerá en el catálogo por 30 días."
      );
    } catch (err) {
      if (rutaComprobante) {
        await sb.storage.from("comprobantes").remove([rutaComprobante]).catch(() => {});
      }
      setError(
        err instanceof Error ? err.message : "No se pudo enviar la solicitud."
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Container className="max-w-3xl py-8 sm:py-12">
      <p className="text-sm font-medium text-primary">Plan Vendedor</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em]">
        Tu tienda en Pegaso
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        {PRECIO_PLAN_CUP} CUP por {DIAS_PLAN} días. Pago manual: revisamos tu
        referencia o comprobante y activamos tu tienda.
      </p>

      <section className="mt-6 rounded-3xl bg-card p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
              <Store className="size-6" aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold">
                {cuenta.planActivo
                  ? "Plan activo"
                  : tiendaVencida
                    ? "Plan vencido"
                    : pagoPendiente
                      ? "Solicitud en revisión"
                      : "Activa tu tienda"}
              </p>
              <p className="text-sm text-muted-foreground">
                {cuenta.planActivo
                  ? `Vence el ${fechaCorta(cuenta.venceEn)} · ${cuenta.diasRestantes ?? 0} días restantes`
                  : tiendaVencida
                    ? "Tu tienda está oculta hasta que renueves."
                    : pagoPendiente
                      ? "Estamos revisando el pago."
                      : "Completa tus datos y envía el pago."}
              </p>
            </div>
          </div>
          {cuenta.planActivo && (
            <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-3 py-1 text-xs font-medium text-success">
              <Check className="size-3.5" aria-hidden="true" /> Activo
            </span>
          )}
        </div>
        {cuenta.ultimoPago && (
          <div className="mt-5">
            <EstadoPago pago={cuenta.ultimoPago} />
          </div>
        )}
      </section>

      {aviso && (
        <p className="mt-4 rounded-2xl bg-success/10 px-4 py-3 text-sm text-success" role="status">
          {aviso}
        </p>
      )}

      {!cuenta.planActivo && !pagoPendiente && (
        <section className="mt-6 rounded-3xl bg-surface-2 p-5 sm:p-6">
          <h2 className="font-semibold">Cómo activar tu plan</h2>
          <ol className="mt-3 grid gap-2 text-sm text-muted-foreground">
            <li>1) Transfiere {PRECIO_PLAN_CUP} CUP y guarda la referencia.</li>
            <li>
              2) Sube el comprobante aquí o envíalo a{" "}
              <a href={`mailto:${CORREO_PAGOS}`} className="font-medium text-primary underline">
                {CORREO_PAGOS}
              </a>
              .
            </li>
            <li>3) Revisamos el pago y activamos tu tienda por {DIAS_PLAN} días.</li>
          </ol>
        </section>
      )}

      {mostrarTienda && (
        <section className="mt-8 border-t border-border-subtle pt-8">
          <h2 className="text-xl font-semibold tracking-tight">Datos de tu tienda</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Estos datos serán públicos cuando tu plan esté activo.
          </p>
          <div className="mt-5 grid gap-5">
            <label className="grid gap-2 text-sm">
              <span className="font-medium">Nombre de la tienda</span>
              <Input
                value={tienda.nombre}
                onChange={(e) => setTienda({ ...tienda, nombre: e.target.value })}
                placeholder="Ej. Cosecha del Valle"
                autoComplete="organization"
              />
            </label>
            <div className="grid min-w-0 gap-4 sm:grid-cols-2">
              <label className="grid min-w-0 gap-2 text-sm">
                <span className="font-medium">Sector</span>
                <Select
                  value={tienda.sector}
                  onChange={(e) => setTienda({ ...tienda, sector: e.target.value })}
                >
                  {SECTORES.map((s) => (
                    <option key={s.valor} value={s.valor}>
                      {s.etiqueta}
                    </option>
                  ))}
                </Select>
              </label>
              <label className="grid min-w-0 gap-2 text-sm">
                <span className="font-medium">Provincia</span>
                <Select
                  value={tienda.provincia}
                  onChange={(e) => setTienda({ ...tienda, provincia: e.target.value })}
                >
                  {PROVINCIAS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </Select>
              </label>
            </div>
            <label className="grid gap-2 text-sm">
              <span className="font-medium">Municipio</span>
              <Input
                value={tienda.municipio}
                onChange={(e) => setTienda({ ...tienda, municipio: e.target.value })}
                placeholder="Ej. Sagua la Grande"
              />
            </label>
            <label className="grid gap-2 text-sm">
              <span className="font-medium">Descripción (opcional)</span>
              <Textarea
                value={tienda.descripcion}
                onChange={(e) => setTienda({ ...tienda, descripcion: e.target.value })}
                rows={3}
                placeholder="Qué vendes y cómo trabajas"
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2 text-sm">
                <span className="font-medium">WhatsApp</span>
                <Input
                  type="tel"
                  value={tienda.telefono}
                  onChange={(e) => setTienda({ ...tienda, telefono: e.target.value })}
                  placeholder="+53 5 123 4567"
                  autoComplete="tel"
                  inputMode="tel"
                />
              </label>
              <label className="grid gap-2 text-sm">
                <span className="font-medium">Dirección de recogida</span>
                <Input
                  value={tienda.direccion}
                  onChange={(e) => setTienda({ ...tienda, direccion: e.target.value })}
                  placeholder="Calle, número, referencia"
                  autoComplete="street-address"
                />
              </label>
            </div>
          </div>
        </section>
      )}

      {tiendaVencida && (
        <div className="mt-6 flex items-start gap-2 rounded-2xl bg-warning/10 p-4 text-sm text-warning">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            Tu tienda está oculta y no se puede editar hasta renovar. Tus
            productos y datos se conservan.
          </p>
        </div>
      )}

      {puedeEnviar && (
        <section className="mt-8 border-t border-border-subtle pt-8">
          <h2 className="text-xl font-semibold tracking-tight">
            {cuenta.planActivo ? "Renovar plan" : "Enviar pago"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Añade la referencia de la transferencia o sube una foto del
            comprobante.
          </p>
          <form onSubmit={enviar} className="mt-5 grid gap-5">
            <label className="grid gap-2 text-sm">
              <span className="font-medium">Referencia del pago (opcional si subes comprobante)</span>
              <Input
                value={referencia}
                onChange={(e) => setReferencia(e.target.value)}
                placeholder="Ej. 123456789"
              />
            </label>
            <label className="grid gap-2 text-sm">
              <span className="font-medium">Comprobante (opcional si pones referencia)</span>
              <span className="flex items-center gap-2 rounded-xl border border-border-subtle bg-card px-3 py-2.5 text-sm">
                <Upload className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <input
                  ref={archivoRef}
                  type="file"
                  accept="image/webp,image/jpeg,image/png"
                  onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
                  className="min-w-0 flex-1 text-xs"
                />
              </span>
              <span className="text-xs text-muted-foreground">
                Imagen JPG, PNG o WebP, máximo 2 MB. Se guarda en un espacio privado.
              </span>
            </label>
            {error && (
              <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
                {error}
              </p>
            )}
            <Button type="submit" size="lg" disabled={enviando}>
              {enviando ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
                  Enviando…
                </>
              ) : cuenta.planActivo ? (
                "Enviar renovación"
              ) : (
                "Enviar solicitud"
              )}
            </Button>
          </form>
        </section>
      )}

      {cuenta.planActivo && (
        <p className="mt-6 text-sm text-muted-foreground">
          Gestiona tu tienda y productos desde{" "}
          <Link href="/mi-cuenta" className="font-medium text-primary underline">
            Mi cuenta
          </Link>
          .
        </p>
      )}
    </Container>
  );
}

function PlanBeneficios() {
  return (
    <ul className="mt-6 grid gap-2 sm:grid-cols-2">
      {BENEFICIOS.map((b) => (
        <li
          key={b}
          className="flex items-start gap-2 rounded-2xl bg-surface-2 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground"
        >
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>{b}</span>
        </li>
      ))}
    </ul>
  );
}
