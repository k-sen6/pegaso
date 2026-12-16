"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  CircleAlert,
  ExternalLink,
  Loader2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Store,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { supabase } from "@/lib/supabase";
import { fechaCorta, useEstadoCuenta } from "@/lib/cuenta";
import { urlComprobante } from "@/lib/subida";

type PagoAdmin = {
  pago_id: string;
  vendedor_id: string;
  email: string | null;
  nombre_cuenta: string;
  tienda_nombre: string;
  tienda_slug: string;
  telefono: string | null;
  direccion: string | null;
  provincia: string;
  municipio: string;
  monto_cup: number;
  metodo: string;
  referencia: string | null;
  comprobante_url: string | null;
  estado: "pendiente" | "aprobado" | "rechazado";
  nota_admin: string | null;
  creado_en: string;
  revisado_en: string | null;
  vence_en: string | null;
  plan_activo: boolean;
};

function EstadoBadge({ estado }: { estado: PagoAdmin["estado"] }) {
  const clases =
    estado === "aprobado"
      ? "bg-success/10 text-success"
      : estado === "rechazado"
        ? "bg-destructive/10 text-destructive"
        : "bg-warning/10 text-warning";
  const texto =
    estado === "aprobado"
      ? "Aprobado"
      : estado === "rechazado"
        ? "Rechazado"
        : "Pendiente";
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${clases}`}>
      {texto}
    </span>
  );
}

export default function PaginaAdmin() {
  const cuenta = useEstadoCuenta();
  const [pagos, setPagos] = useState<PagoAdmin[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState<"pendientes" | "todos">("pendientes");
  const [error, setError] = useState<string | null>(null);
  const [accion, setAccion] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    const sb = supabase;
    if (!sb || !cuenta.esAdmin) {
      setCargando(false);
      return;
    }
    setCargando(true);
    setError(null);
    try {
      const { data, error: err } = await sb.rpc("listar_pagos_admin");
      if (err) throw err;
      const lista = (data ?? []) as PagoAdmin[];
      setPagos(lista);
      const rutas = Array.from(
        new Set(
          lista
            .map((p) => p.comprobante_url)
            .filter((r): r is string => Boolean(r))
        )
      );
      const firmadas = await Promise.all(
        rutas.map(async (ruta) => [ruta, await urlComprobante(sb, ruta)] as const)
      );
      const mapa: Record<string, string> = {};
      for (const [ruta, url] of firmadas) {
        if (url) mapa[ruta] = url;
      }
      setUrls(mapa);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "No se pudieron cargar los pagos."
      );
    } finally {
      setCargando(false);
    }
  }, [cuenta.esAdmin]);

  useEffect(() => {
    if (cuenta.cargando) return;
    void cargar();
  }, [cuenta.cargando, cargar]);

  if (cuenta.cargando) {
    return (
      <Container className="max-w-5xl py-10">
        <div className="h-8 w-44 animate-pulse rounded-lg bg-surface-2" />
        <div className="mt-6 h-40 animate-pulse rounded-3xl bg-surface-2" />
      </Container>
    );
  }

  if (!cuenta.session) {
    return (
      <Container className="max-w-lg py-16 text-center">
        <ShieldCheck className="mx-auto size-10 text-muted-foreground" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-semibold">Panel de administración</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Inicia sesión con una cuenta administradora para revisar pagos.
        </p>
        <Button asChild className="mt-5">
          <Link href="/entrar">Entrar</Link>
        </Button>
      </Container>
    );
  }

  if (!cuenta.esAdmin) {
    return (
      <Container className="max-w-lg py-16 text-center">
        <CircleAlert className="mx-auto size-10 text-destructive" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-semibold">Acceso restringido</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Esta cuenta no tiene permisos de administración.
        </p>
        <Button asChild variant="outline" className="mt-5">
          <Link href="/mi-cuenta">Volver a mi cuenta</Link>
        </Button>
      </Container>
    );
  }

  const visibles =
    filtro === "pendientes"
      ? pagos.filter((p) => p.estado === "pendiente")
      : pagos;
  const pendientes = pagos.filter((p) => p.estado === "pendiente").length;

  async function aprobar(pago: PagoAdmin) {
    const sb = supabase;
    if (!sb) return;
    const ok = confirm(
      `¿Aprobar el pago de ${pago.tienda_nombre}? Se activarán 30 días de Plan Vendedor.`
    );
    if (!ok) return;
    setAccion(pago.pago_id);
    setError(null);
    try {
      const { error: err } = await sb.rpc("aprobar_pago", {
        pago_id: pago.pago_id,
      });
      if (err) throw err;
      await Promise.all([cargar(), cuenta.recargar()]);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "No se pudo aprobar el pago."
      );
    } finally {
      setAccion(null);
    }
  }

  async function rechazar(pago: PagoAdmin) {
    const sb = supabase;
    if (!sb) return;
    const nota = prompt(
      "Motivo del rechazo (opcional, se mostrará al vendedor):"
    );
    if (nota === null) return;
    setAccion(pago.pago_id);
    setError(null);
    try {
      const { error: err } = await sb.rpc("rechazar_pago", {
        pago_id: pago.pago_id,
        nota: nota.trim() || null,
      });
      if (err) throw err;
      await cargar();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "No se pudo rechazar el pago."
      );
    } finally {
      setAccion(null);
    }
  }

  return (
    <Container className="max-w-5xl py-8 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-primary">Pegaso</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.04em]">
            Pagos y planes
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Aprueba los pagos del Plan Vendedor. También puedes hacerlo desde el
            SQL Editor de Supabase.
          </p>
        </div>
        <Button variant="outline" onClick={() => void cargar()} disabled={cargando}>
          {cargando ? (
            <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
          ) : null}
          Actualizar
        </Button>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={filtro === "pendientes" ? "default" : "outline"}
          onClick={() => setFiltro("pendientes")}
        >
          Pendientes ({pendientes})
        </Button>
        <Button
          size="sm"
          variant={filtro === "todos" ? "default" : "outline"}
          onClick={() => setFiltro("todos")}
        >
          Todos ({pagos.length})
        </Button>
      </div>

      {error && (
        <p className="mt-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {cargando ? (
        <div className="mt-6 grid gap-4">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-3xl bg-surface-2" />
          ))}
        </div>
      ) : visibles.length === 0 ? (
        <div className="mt-6 rounded-3xl bg-surface-2 p-8 text-center">
          <Store className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
          <p className="mt-3 font-medium">
            {filtro === "pendientes"
              ? "No hay pagos pendientes"
              : "Todavía no hay pagos"}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Cuando un vendedor envíe su referencia o comprobante, aparecerá aquí.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4">
          {visibles.map((pago) => {
            const comprobante = pago.comprobante_url
              ? urls[pago.comprobante_url]
              : null;
            return (
              <article
                key={pago.pago_id}
                className="rounded-3xl bg-card p-5 shadow-card"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold">{pago.tienda_nombre}</h2>
                      <EstadoBadge estado={pago.estado} />
                      {pago.plan_activo && (
                        <span className="rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
                          Plan activo hasta {fechaCorta(pago.vence_en)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {pago.monto_cup} CUP · {fechaCorta(pago.creado_en)}
                      {pago.referencia ? ` · Ref. ${pago.referencia}` : ""}
                    </p>
                  </div>
                  {pago.estado === "pendiente" && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => void aprobar(pago)}
                        disabled={accion === pago.pago_id}
                      >
                        {accion === pago.pago_id ? (
                          <Loader2 className="mr-1 size-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Check className="mr-1 size-4" aria-hidden="true" />
                        )}
                        Aprobar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void rechazar(pago)}
                        disabled={accion === pago.pago_id}
                      >
                        <X className="mr-1 size-4" aria-hidden="true" />
                        Rechazar
                      </Button>
                    </div>
                  )}
                </div>

                <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                  <p className="flex items-center gap-2">
                    <Mail className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="break-all">{pago.email ?? "Sin correo"}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span>{pago.telefono ?? "Sin WhatsApp"}</span>
                  </p>
                  <p className="flex items-center gap-2 sm:col-span-2">
                    <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span>
                      {pago.municipio}, {pago.provincia} · {pago.direccion ?? "Sin dirección"}
                    </span>
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {comprobante ? (
                    <a
                      href={comprobante}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                    >
                      Ver comprobante
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  ) : pago.comprobante_url ? (
                    <span className="text-sm text-muted-foreground">
                      Comprobante adjunto (no se pudo generar el enlace)
                    </span>
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      Sin comprobante adjunto
                    </span>
                  )}
                  {pago.nota_admin && (
                    <span className="text-sm text-muted-foreground">
                      Nota: {pago.nota_admin}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </Container>
  );
}
