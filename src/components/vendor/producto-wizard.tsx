"use client";
/* eslint-disable @next/next/no-img-element */

import { useRef, useState, type FocusEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BatteryCharging,
  BookOpen,
  Camera,
  Car,
  Check,
  CircleAlert,
  Cpu,
  Dumbbell,
  Hammer,
  HeartPulse,
  House,
  Image as ImageIcon,
  Loader2,
  Music,
  Package,
  Palette,
  PawPrint,
  Pencil,
  Plane,
  PlugZap,
  Shirt,
  ShieldCheck,
  Smartphone,
  Sofa,
  Sparkles,
  Sprout,
  Tag,
  ToyBrick,
  Truck,
  UploadCloud,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConnectionIndicator } from "@/components/connection-indicator";
import { Input, Textarea } from "@/components/ui/input";
import { cn } from "cn";
import { formatoPeso } from "@/lib/compresor";
import {
  descuentoPrecio,
  formatearPrecio,
  MONEDAS,
} from "@/lib/precio";
import { SECTORES, SECTOR_LABELS } from "@/lib/perfil-opciones";
import type { CondicionProducto } from "@/lib/catalogo";
import {
  condicionTexto,
  garantiaTexto,
} from "@/lib/producto-presentacion";
import {
  PASOS_PRODUCTO,
  type ProductoForm,
} from "@/lib/producto-form";

const SECTOR_ICONS: Record<string, LucideIcon> = {
  agroalimentario: Sprout,
  textil: Shirt,
  artesania: Palette,
  servicios: Wrench,
  tic: Cpu,
  belleza: Sparkles,
  hogar: House,
  muebles: Sofa,
  electrodomesticos: PlugZap,
  electronica: Smartphone,
  ferreteria: Hammer,
  autopartes: Car,
  salud: HeartPulse,
  deportes: Dumbbell,
  juguetes: ToyBrick,
  mascotas: PawPrint,
  libros: BookOpen,
  arte: Music,
  energia: BatteryCharging,
  turismo: Plane,
  otros: Package,
};

const SECTOR_AYUDAS: Record<string, string> = {
  agroalimentario: "Alimentos y bebidas",
  textil: "Ropa y accesorios",
  artesania: "Piezas hechas a mano",
  servicios: "Trabajos y encargos",
  tic: "Tecnología y digital",
  belleza: "Cuidado personal y estética",
  hogar: "Artículos para el día a día",
  muebles: "Para casa y oficina",
  electrodomesticos: "Equipos para el hogar",
  electronica: "Equipos y accesorios",
  ferreteria: "Herramientas y materiales",
  autopartes: "Piezas y accesorios",
  salud: "Bienestar y cuidado",
  deportes: "Ejercicio y aire libre",
  juguetes: "Para todas las edades",
  mascotas: "Productos y cuidados",
  libros: "Lectura y escritorio",
  arte: "Obras e instrumentos",
  energia: "Equipos y soluciones",
  turismo: "Estadías y experiencias",
  otros: "Si no encaja en otra categoría",
};

const TITULOS = [
  "¿Cómo se llama tu producto?",
  "¿A qué sector pertenece tu producto?",
  "Cuéntanos un poco sobre tu producto",
  "¿Cuál será el precio y la moneda?",
  "¡Añade una imagen a tu producto!",
  "¿Quieres destacar este producto?",
];

const AYUDAS = [
  "Usa un nombre corto y fácil de recordar. Será lo primero que vean los compradores.",
  "Elige la categoría que mejor describa lo que vendes.",
  "Describe qué es, cómo se hace y qué lo hace especial. Un buen detalle ayuda a vender.",
  "Elige CUP o USD e indica el precio final. No se convierte: el comprador verá exactamente esa moneda.",
  "Una foto clara y bien iluminada hace que tu producto destaque. Se optimiza automáticamente para ahorrar datos y almacenamiento.",
  "Los productos destacados aparecen con mayor visibilidad en el catálogo. Es opcional.",
];

const CONDICIONES: { valor: CondicionProducto | ""; etiqueta: string }[] = [
  { valor: "", etiqueta: "Sin especificar" },
  { valor: "nuevo", etiqueta: "Nuevo" },
  { valor: "usado", etiqueta: "Usado" },
  { valor: "reacondicionado", etiqueta: "Reacondicionado" },
];

function alEnfocar(e: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) {
  const el = e.currentTarget;
  window.setTimeout(() => {
    el.scrollIntoView({ block: "center", behavior: "smooth" });
  }, 250);
}

interface ProductoWizardProps {
  editando: boolean;
  paso: number;
  revisando: boolean;
  direccion: 1 | -1;
  form: ProductoForm;
  preview: string | null;
  error: string | null;
  errorImagen: string | null;
  comprimiendo: boolean;
  subiendo: boolean;
  onCerrar: () => void;
  onCambiar: (parcial: Partial<ProductoForm>) => void;
  onContinuar: () => void;
  onAtras: () => void;
  onEditarPaso: (paso: number) => void;
  onPublicar: () => void;
  onImagen: (file: File) => void;
  onQuitarImagen: () => void;
}

export function ProductoWizard({
  editando,
  paso,
  revisando,
  direccion,
  form,
  preview,
  error,
  errorImagen,
  comprimiendo,
  subiendo,
  onCerrar,
  onCambiar,
  onContinuar,
  onAtras,
  onEditarPaso,
  onPublicar,
  onImagen,
  onQuitarImagen,
}: ProductoWizardProps) {
  const galeriaRef = useRef<HTMLInputElement>(null);
  const camaraRef = useRef<HTMLInputElement>(null);
  const [arrastrando, setArrastrando] = useState(false);

  const progreso = revisando
    ? 100
    : Math.round(((paso + 1) / PASOS_PRODUCTO) * 100);
  const vista = revisando ? "resumen" : `paso-${paso}`;

  function elegirArchivo(file: File | undefined) {
    if (file) onImagen(file);
  }

  return (
    <section
      className="flex h-dvh w-full flex-col overflow-hidden bg-background"
      aria-label={editando ? "Editar producto" : "Nuevo producto"}
    >
      <div className="shrink-0 border-b border-border-subtle bg-background/95 px-4 pb-4 pt-[calc(env(safe-area-inset-top)+0.9rem)] backdrop-blur-xl sm:px-7 sm:pt-5">
        <div className="mx-auto w-full max-w-2xl">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
                {revisando
                  ? "Revisión final"
                  : `Paso ${paso + 1} de ${PASOS_PRODUCTO}`}
              </p>
              <h2
                id="producto-wizard-titulo"
                className="mt-1 text-lg font-semibold tracking-[-0.03em]"
              >
                {editando ? "Editar producto" : "Crear producto"}
              </h2>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <ConnectionIndicator className="hidden sm:inline-flex" />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={onCerrar}
                disabled={subiendo}
                aria-label="Volver y guardar borrador"
                title="Volver y guardar borrador"
              >
                <ArrowLeft className="size-5" aria-hidden="true" />
              </Button>
            </div>
          </div>

            <div className="mt-4 flex items-center gap-3">
              <div
                className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progreso}
                aria-label="Progreso de creación"
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
                  style={{ width: `${progreso}%` }}
                />
              </div>
              <span className="w-10 text-right text-xs font-semibold tabular-nums text-muted-foreground">
                {progreso}%
              </span>
            </div>

            <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
              {Array.from({ length: PASOS_PRODUCTO }, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-1.5 flex-1 rounded-full transition-colors duration-300",
                    i < paso || revisando ? "bg-primary/70" : "bg-muted"
                  )}
                />
              ))}
            </div>
          </div>
        </div>

        <form
            onSubmit={(e) => {
              e.preventDefault();
              if (subiendo || comprimiendo) return;
              if (revisando) onPublicar();
              else onContinuar();
            }}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-7">
              <div
                key={vista}
                className={cn(
                  "mx-auto w-full max-w-2xl",
                  direccion > 0
                    ? "wizard-enter-forward"
                    : "wizard-enter-back"
                )}
              >
                {revisando ? (
                  <Revision
                    form={form}
                    preview={preview}
                    onEditarPaso={onEditarPaso}
                  />
                ) : (
                  <>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary/80">
                      {revisando ? "Todo listo" : "Tu producto"}
                    </p>
                    <h3 className="mt-2 text-2xl font-semibold leading-tight tracking-[-0.035em] sm:text-3xl">
                      {TITULOS[paso]}
                    </h3>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                      {AYUDAS[paso]}
                    </p>

                    <div className="mt-6 sm:mt-7">
                      {paso === 0 && (
                        <PasoNombre form={form} onCambiar={onCambiar} />
                      )}
                      {paso === 1 && (
                        <PasoSector form={form} onCambiar={onCambiar} />
                      )}
                      {paso === 2 && (
                        <PasoDescripcion
                          form={form}
                          onCambiar={onCambiar}
                        />
                      )}
                      {paso === 3 && (
                        <PasoPrecio form={form} onCambiar={onCambiar} />
                      )}
                      {paso === 4 && (
                        <PasoFoto
                          form={form}
                          preview={preview}
                          comprimiendo={comprimiendo}
                          errorImagen={errorImagen}
                          arrastrando={arrastrando}
                          onArrastrando={setArrastrando}
                          onElegirArchivo={elegirArchivo}
                          onAbrirCamara={() => camaraRef.current?.click()}
                          onAbrirGaleria={() => galeriaRef.current?.click()}
                          onQuitarImagen={onQuitarImagen}
                        />
                      )}
                      {paso === 5 && (
                        <PasoDestacado form={form} onCambiar={onCambiar} />
                      )}
                    </div>
                  </>
                )}

                {error && (
                  <div
                    role="alert"
                    className="mt-5 flex items-start gap-2.5 rounded-2xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                  >
                    <CircleAlert
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{error}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="shrink-0 border-t border-border-subtle bg-card/95 px-5 pb-[calc(env(safe-area-inset-bottom)+0.9rem)] pt-4 backdrop-blur-xl sm:px-7 sm:pb-5">
              <div className="mx-auto flex max-w-2xl items-center gap-2">
                {revisando ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onAtras}
                      disabled={subiendo}
                      className="px-4"
                    >
                      <ArrowLeft className="size-4" aria-hidden="true" />
                      <span className="hidden sm:inline">Seguir editando</span>
                      <span className="sm:hidden">Editar</span>
                    </Button>
                    <Button
                      type="submit"
                      size="lg"
                      disabled={subiendo}
                      className="ml-auto min-w-0 flex-1 sm:flex-none"
                    >
                      {subiendo ? (
                        <>
                          <Loader2
                            className="size-4 animate-spin"
                            aria-hidden="true"
                          />
                          {editando ? "Guardando…" : "Publicando…"}
                        </>
                      ) : (
                        <>
                          <Sparkles className="size-4" aria-hidden="true" />
                          {editando ? "Guardar cambios" : "Publicar producto"}
                        </>
                      )}
                    </Button>
                  </>
                ) : (
                  <>
                    {paso > 0 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={onAtras}
                        disabled={subiendo}
                      >
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        Atrás
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={onCerrar}
                        disabled={subiendo}
                      >
                        Cancelar
                      </Button>
                    )}
                    <Button
                      type="submit"
                      size="lg"
                      disabled={subiendo || comprimiendo}
                      className="ml-auto min-w-0 flex-1 sm:flex-none"
                    >
                      {paso === 5 ? "Revisar producto" : "Continuar"}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Button>
                  </>
                )}
              </div>
              {!editando && (
                <p className="mx-auto mt-2 max-w-2xl text-center text-[11px] text-muted-foreground">
                  Tu borrador se guarda automáticamente para que no pierdas el
                  avance.
                </p>
              )}
            </div>
          </form>

          <input
            ref={galeriaRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              elegirArchivo(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <input
            ref={camaraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              elegirArchivo(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
    </section>
  );
}

function PasoNombre({
  form,
  onCambiar,
}: {
  form: ProductoForm;
  onCambiar: (parcial: Partial<ProductoForm>) => void;
}) {
  return (
    <div>
      <label
        htmlFor="producto-nombre"
        className="text-sm font-medium text-foreground"
      >
        Nombre del producto
      </label>
      <div className="relative mt-2">
        <Package
          className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          id="producto-nombre"
          value={form.nombre}
          onChange={(e) => onCambiar({ nombre: e.target.value })}
          onFocus={alEnfocar}
          placeholder="Ej. Conserva de mango"
          autoComplete="off"
          maxLength={80}
          className="h-14 rounded-2xl border-border-subtle bg-card pl-12 text-lg shadow-card"
        />
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>Será el título visible en el catálogo.</span>
        <span className="tabular-nums">{form.nombre.length}/80</span>
      </div>
    </div>
  );
}

function PasoSector({
  form,
  onCambiar,
}: {
  form: ProductoForm;
  onCambiar: (parcial: Partial<ProductoForm>) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Sector del producto"
      className="grid gap-3 sm:grid-cols-2"
    >
      {SECTORES.map((sector) => {
        const Icono = SECTOR_ICONS[sector.valor] ?? Package;
        const activo = form.sector === sector.valor;
        return (
          <button
            key={sector.valor}
            type="button"
            role="radio"
            aria-checked={activo}
            onClick={() => onCambiar({ sector: sector.valor })}
            className={cn(
              "group flex items-center gap-3 rounded-2xl p-3.5 text-left outline-none transition-all duration-200 focus-visible:ring-3 focus-visible:ring-ring/30",
              activo
                ? "bg-primary/10 shadow-card ring-1 ring-primary/30"
                : "bg-card hover:bg-surface-2"
            )}
          >
            <span
              className={cn(
                "grid size-11 shrink-0 place-items-center rounded-full transition-colors",
                activo
                  ? "bg-primary text-primary-foreground"
                  : "bg-surface-2 text-muted-foreground group-hover:text-foreground"
              )}
            >
              <Icono className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">
                {sector.etiqueta}
              </span>
              <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                {SECTOR_AYUDAS[sector.valor]}
              </span>
            </span>
            <span
              className={cn(
                "grid size-5 shrink-0 place-items-center rounded-full border transition-colors",
                activo
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-transparent"
              )}
            >
              <Check className="size-3" aria-hidden="true" />
            </span>
          </button>
        );
      })}
    </div>
  );
}

function PasoDescripcion({
  form,
  onCambiar,
}: {
  form: ProductoForm;
  onCambiar: (parcial: Partial<ProductoForm>) => void;
}) {
  return (
    <div>
      <label
        htmlFor="producto-descripcion"
        className="text-sm font-medium text-foreground"
      >
        Descripción
      </label>
      <Textarea
        id="producto-descripcion"
        value={form.descripcion}
        onChange={(e) => onCambiar({ descripcion: e.target.value })}
        onFocus={alEnfocar}
        placeholder="Describe tu producto..."
        maxLength={600}
        rows={7}
        className="mt-2 min-h-[190px] rounded-2xl border-border-subtle bg-card text-base leading-relaxed shadow-card sm:min-h-[220px]"
      />
      <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>Puedes mencionar el origen, el proceso o el uso.</span>
        <span className="tabular-nums">{form.descripcion.length}/600</span>
      </div>
    </div>
  );
}

function PasoPrecio({
  form,
  onCambiar,
}: {
  form: ProductoForm;
  onCambiar: (parcial: Partial<ProductoForm>) => void;
}) {
  const esUsd = form.moneda === "USD";
  const precioActual = esUsd ? form.precio_usd : form.precio_cup;
  const precioAnterior = esUsd
    ? form.precio_anterior_usd
    : form.precio_anterior_cup;
  const descuento = descuentoPrecio(precioActual, precioAnterior || null);

  function cambiarPrecio(valor: number) {
    onCambiar(esUsd ? { precio_usd: valor } : { precio_cup: valor });
  }

  function cambiarPrecioAnterior(valor: number) {
    onCambiar(
      esUsd
        ? { precio_anterior_usd: valor }
        : { precio_anterior_cup: valor }
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-foreground">Moneda</span>
          <div
            role="radiogroup"
            aria-label="Moneda del precio"
            className="inline-flex rounded-full bg-surface-2 p-1"
          >
            {MONEDAS.map((moneda) => {
              const activo = form.moneda === moneda.valor;
              return (
                <button
                  key={moneda.valor}
                  type="button"
                  role="radio"
                  aria-checked={activo}
                  onClick={() => onCambiar({ moneda: moneda.valor })}
                  className={cn(
                    "min-h-9 rounded-full px-4 text-xs font-semibold transition-colors",
                    activo
                      ? "bg-card text-foreground shadow-card"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {moneda.etiqueta}
                </button>
              );
            })}
          </div>
        </div>

        <label
          htmlFor="producto-precio"
          className="mt-4 block text-sm font-medium text-foreground"
        >
          Precio de venta
        </label>
        <div className="relative mt-2">
          <Input
            id="producto-precio"
            type="number"
            min="0"
            step={esUsd ? "0.01" : "1"}
            inputMode={esUsd ? "decimal" : "numeric"}
            value={precioActual || ""}
            onChange={(e) => cambiarPrecio(Number(e.target.value) || 0)}
            onFocus={alEnfocar}
            onWheel={(e) => e.currentTarget.blur()}
            placeholder="0"
            className="h-16 rounded-2xl border-border-subtle bg-card pl-5 pr-20 text-2xl font-semibold tracking-[-0.03em] shadow-card"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-surface-2 px-3 py-1 text-xs font-semibold text-muted-foreground">
            {form.moneda}
          </span>
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-2xl bg-surface-2 px-4 py-3 text-sm text-muted-foreground">
          <Sparkles
            className="size-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span>
            {precioActual > 0
              ? `Se mostrará como ${formatearPrecio(form.moneda, precioActual)}`
              : "Escribe el precio final que verán los compradores."}
          </span>
        </div>
        <p className="mt-2 px-1 text-xs leading-relaxed text-muted-foreground">
          No hacemos conversión entre monedas. El precio anterior debe estar en
          la misma moneda.
        </p>
      </div>

      <div className="rounded-3xl bg-card p-4 shadow-card sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Detalles opcionales</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Solo se mostrarán si los completas.
            </p>
          </div>
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-muted-foreground">
            <Tag className="size-4" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="producto-precio-anterior"
              className="text-xs font-medium text-muted-foreground"
            >
              Precio anterior
            </label>
            <div className="relative mt-2">
              <Input
                id="producto-precio-anterior"
                type="number"
                min="0"
                step={esUsd ? "0.01" : "1"}
                inputMode={esUsd ? "decimal" : "numeric"}
                value={precioAnterior || ""}
                onChange={(e) =>
                  cambiarPrecioAnterior(Number(e.target.value) || 0)
                }
                onFocus={alEnfocar}
                onWheel={(e) => e.currentTarget.blur()}
                placeholder="Sin oferta"
                className="h-12 rounded-2xl border-border-subtle bg-background pr-16 text-base font-semibold shadow-none"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                {form.moneda}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
              {descuento
                ? `Se mostrará con un descuento del ${descuento}%.`
                : "Déjalo vacío si no está en oferta."}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium text-muted-foreground">Estado</p>
            <div
              role="radiogroup"
              aria-label="Estado del producto"
              className="mt-2 grid grid-cols-2 gap-1.5"
            >
              {CONDICIONES.map((condicion) => {
                const activo = form.condicion === condicion.valor;
                return (
                  <button
                    key={condicion.valor || "sin-especificar"}
                    type="button"
                    role="radio"
                    aria-checked={activo}
                    onClick={() => onCambiar({ condicion: condicion.valor })}
                    className={cn(
                      "min-h-11 rounded-xl px-2 text-xs font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/30",
                      activo
                        ? "bg-primary/10 text-primary ring-1 ring-primary/30"
                        : "bg-background text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {condicion.etiqueta}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            role="switch"
            aria-checked={form.envio_disponible}
            onClick={() =>
              onCambiar({ envio_disponible: !form.envio_disponible })
            }
            className={cn(
              "flex items-center gap-3 rounded-2xl p-3 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/30",
              form.envio_disponible
                ? "bg-primary/10 ring-1 ring-primary/30"
                : "bg-background hover:bg-surface-2"
            )}
          >
            <span
              className={cn(
                "grid size-10 shrink-0 place-items-center rounded-full",
                form.envio_disponible
                  ? "bg-primary text-primary-foreground"
                  : "bg-surface-2 text-muted-foreground"
              )}
            >
              <Truck className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">Ofrezco envío</span>
              <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
                Coordínalo con el comprador.
              </span>
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "relative h-6 w-10 shrink-0 rounded-full transition-colors",
                form.envio_disponible ? "bg-primary" : "bg-muted"
              )}
            >
              <span
                className={cn(
                  "absolute top-1 size-4 rounded-full bg-white shadow-sm transition-all",
                  form.envio_disponible ? "left-5" : "left-1"
                )}
              />
            </span>
          </button>

          <div>
            <label
              htmlFor="producto-garantia"
              className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
            >
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              Garantía
            </label>
            <div className="relative mt-2">
              <Input
                id="producto-garantia"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={form.garantia_dias || ""}
                onChange={(e) =>
                  onCambiar({ garantia_dias: Number(e.target.value) || 0 })
                }
                onFocus={alEnfocar}
                onWheel={(e) => e.currentTarget.blur()}
                placeholder="Sin garantía"
                className="h-12 rounded-2xl border-border-subtle bg-background pr-14 text-base shadow-none"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                días
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PasoFoto({
  form,
  preview,
  comprimiendo,
  errorImagen,
  arrastrando,
  onArrastrando,
  onElegirArchivo,
  onAbrirCamara,
  onAbrirGaleria,
  onQuitarImagen,
}: {
  form: ProductoForm;
  preview: string | null;
  comprimiendo: boolean;
  errorImagen: string | null;
  arrastrando: boolean;
  onArrastrando: (valor: boolean) => void;
  onElegirArchivo: (file: File | undefined) => void;
  onAbrirCamara: () => void;
  onAbrirGaleria: () => void;
  onQuitarImagen: () => void;
}) {
  return (
    <div>
      <p className="mb-3 text-xs text-muted-foreground">
        1 foto por producto. Se optimiza en tu teléfono para ahorrar datos y almacenamiento.
      </p>
      {preview ? (
        <div className="overflow-hidden rounded-3xl bg-card shadow-card">
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted sm:max-h-[320px]">
            <img
              src={preview}
              alt="Vista previa del producto"
              className="size-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent p-4 pt-10">
              <p className="truncate text-sm font-semibold text-white">
                {form.nombre || "Imagen del producto"}
              </p>
              <p className="mt-0.5 text-xs text-white/80">
                {form.blob
                  ? `${form.ancho}×${form.alto}px · ${formatoPeso(form.pesoOriginal)} → ${formatoPeso(form.pesoBytes)} (optimizada)`
                  : "Imagen actual"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 p-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onAbrirGaleria}
              disabled={comprimiendo}
            >
              <UploadCloud className="size-4" aria-hidden="true" />
              Cambiar
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onAbrirCamara}
              disabled={comprimiendo}
            >
              <Camera className="size-4" aria-hidden="true" />
              Cámara
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onQuitarImagen}
              disabled={comprimiendo}
              className="ml-auto text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              Quitar
            </Button>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            onArrastrando(true);
          }}
          onDragLeave={() => onArrastrando(false)}
          onDrop={(e) => {
            e.preventDefault();
            onArrastrando(false);
            onElegirArchivo(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            "rounded-3xl border-2 border-dashed px-5 py-8 text-center transition-colors sm:py-10",
            arrastrando
              ? "border-primary bg-primary/10"
              : "border-border-subtle bg-surface-2"
          )}
        >
          {comprimiendo ? (
            <div className="flex flex-col items-center gap-3 py-4">
              <Loader2
                className="size-9 animate-spin text-primary"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold">Optimizando imagen…</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  La foto se prepara antes de subirla.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="mx-auto grid size-16 place-items-center rounded-full bg-primary/10 text-primary">
                <ImageIcon className="size-7" aria-hidden="true" />
              </div>
              <p className="mt-4 text-base font-semibold">
                Añade una foto que enamore
              </p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
                Toma una foto ahora o elige una de tu galería. Se comprime
                automáticamente para que suba rápido.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Button type="button" onClick={onAbrirCamara}>
                  <Camera className="size-4" aria-hidden="true" />
                  Tomar foto
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={onAbrirGaleria}
                >
                  <UploadCloud className="size-4" aria-hidden="true" />
                  Galería
                </Button>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">
                También puedes arrastrar una imagen aquí.
              </p>
            </>
          )}
        </div>
      )}

      {errorImagen && (
        <p className="mt-3 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorImagen}
        </p>
      )}
    </div>
  );
}

function PasoDestacado({
  form,
  onCambiar,
}: {
  form: ProductoForm;
  onCambiar: (parcial: Partial<ProductoForm>) => void;
}) {
  return (
    <div>
      <button
        type="button"
        role="switch"
        aria-checked={form.destacado}
        onClick={() => onCambiar({ destacado: !form.destacado })}
        className={cn(
          "flex w-full items-start gap-4 rounded-3xl p-5 text-left outline-none transition-all duration-200 focus-visible:ring-3 focus-visible:ring-ring/30",
          form.destacado
            ? "bg-primary/10 shadow-card ring-1 ring-primary/30"
            : "bg-card hover:bg-surface-2"
        )}
      >
        <span
          className={cn(
            "grid size-12 shrink-0 place-items-center rounded-full transition-colors",
            form.destacado
              ? "bg-primary text-primary-foreground"
              : "bg-surface-2 text-muted-foreground"
          )}
        >
          <Sparkles className="size-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold">
            Destacar en el catálogo
          </span>
          <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
            Dale mayor visibilidad a tu producto. Aparecerá con una marca
            especial y podrá llamar más la atención de los compradores.
          </span>
          <span
            className={cn(
              "mt-3 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold",
              form.destacado
                ? "bg-primary/10 text-primary"
                : "bg-surface-2 text-muted-foreground"
            )}
          >
            {form.destacado ? "Sí, quiero destacarlo" : "No, publicar normal"}
          </span>
        </span>
        <span
          className={cn(
            "relative mt-1 h-7 w-12 shrink-0 rounded-full transition-colors duration-200",
            form.destacado ? "bg-primary" : "bg-muted"
          )}
          aria-hidden="true"
        >
          <span
            className={cn(
              "absolute top-1 size-5 rounded-full bg-white shadow-sm transition-all duration-200",
              form.destacado ? "left-6" : "left-1"
            )}
          />
        </span>
      </button>

      <p className="mt-3 px-1 text-xs leading-relaxed text-muted-foreground">
        Esta opción es opcional y puedes cambiarla más tarde desde la edición
        del producto.
      </p>
    </div>
  );
}

function Revision({
  form,
  preview,
  onEditarPaso,
}: {
  form: ProductoForm;
  preview: string | null;
  onEditarPaso: (paso: number) => void;
}) {
  const sector = SECTOR_LABELS[form.sector] ?? form.sector;
  const esUsd = form.moneda === "USD";
  const precioActual = esUsd ? form.precio_usd : form.precio_cup;
  const precioAnterior = esUsd
    ? form.precio_anterior_usd
    : form.precio_anterior_cup;
  const precioTexto =
    precioActual > 0
      ? formatearPrecio(form.moneda, precioActual)
      : "Precio pendiente";
  const detalleComercial = [
    precioAnterior > precioActual
      ? `Antes ${formatearPrecio(form.moneda, precioAnterior)}`
      : null,
    condicionTexto(form.condicion || null),
    form.envio_disponible ? "Envío disponible" : null,
    form.garantia_dias > 0 ? garantiaTexto(form.garantia_dias) : null,
  ]
    .filter((detalle): detalle is string => Boolean(detalle))
    .join(" · ");

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary/80">
        Todo listo
      </p>
      <h3 className="mt-2 text-2xl font-semibold leading-tight tracking-[-0.035em] sm:text-3xl">
        Revisa tu producto
      </h3>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
        Comprueba que todo se vea bien. Puedes editar cualquier detalle antes de
        publicar.
      </p>

      <div className="mt-6 overflow-hidden rounded-3xl bg-card shadow-premium">
        <div className="grid sm:grid-cols-[190px_1fr]">
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted sm:aspect-auto sm:h-full sm:min-h-[190px]">
            {preview ? (
              <img
                src={preview}
                alt={form.nombre || "Producto"}
                className="size-full object-cover"
              />
            ) : (
              <div className="flex size-full flex-col items-center justify-center gap-2 bg-surface-2 px-4 text-muted-foreground">
                <ImageIcon className="size-8" aria-hidden="true" />
                <span className="text-xs">Sin fotografía</span>
              </div>
            )}
          </div>
          <div className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
                {sector}
              </span>
              {form.condicion && (
                <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
                  {condicionTexto(form.condicion)}
                </span>
              )}
              {form.destacado && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                  <Sparkles className="size-3" aria-hidden="true" />
                  Destacado
                </span>
              )}
            </div>
            <h4 className="mt-3 break-words text-xl font-semibold leading-snug tracking-[-0.03em]">
              {form.nombre.trim() || "Producto sin nombre"}
            </h4>
            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              <p className="font-mono text-2xl font-semibold tracking-[-0.03em]">
                {precioTexto}
              </p>
              {precioAnterior > precioActual && (
                <p className="font-mono text-sm text-muted-foreground line-through">
                  {formatearPrecio(form.moneda, precioAnterior)}
                </p>
              )}
            </div>
            <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
              {form.descripcion.trim() ||
                "Todavía no has añadido una descripción."}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <RevisionItem
          icono={Package}
          etiqueta="Nombre"
          valor={form.nombre.trim() || "Sin nombre"}
          onEditar={() => onEditarPaso(0)}
        />
        <RevisionItem
          icono={SECTOR_ICONS[form.sector] ?? Package}
          etiqueta="Sector"
          valor={sector}
          onEditar={() => onEditarPaso(1)}
        />
        <RevisionItem
          icono={Pencil}
          etiqueta="Descripción"
          valor={form.descripcion.trim() || "Sin descripción"}
          onEditar={() => onEditarPaso(2)}
          className="sm:col-span-2"
        />
        <RevisionItem
          icono={Sparkles}
          etiqueta="Precio"
          valor={precioTexto}
          onEditar={() => onEditarPaso(3)}
        />
        <RevisionItem
          icono={Tag}
          etiqueta="Detalles comerciales"
          valor={detalleComercial || "Sin detalles adicionales"}
          onEditar={() => onEditarPaso(3)}
        />
        <RevisionItem
          icono={ImageIcon}
          etiqueta="Fotografía"
          valor={
            preview
              ? form.blob
                ? `${form.ancho}×${form.alto}px · ${formatoPeso(
                    form.pesoBytes
                  )}`
                : "Imagen actual"
              : "Sin fotografía"
          }
          onEditar={() => onEditarPaso(4)}
        />
        <RevisionItem
          icono={Sparkles}
          etiqueta="Catálogo"
          valor={
            form.destacado ? "Producto destacado" : "Publicación normal"
          }
          onEditar={() => onEditarPaso(5)}
          className="sm:col-span-2"
        />
      </div>
    </div>
  );
}

function RevisionItem({
  icono: Icono,
  etiqueta,
  valor,
  onEditar,
  className,
}: {
  icono: LucideIcon;
  etiqueta: string;
  valor: string;
  onEditar: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-2xl bg-card p-4 shadow-card",
        className
      )}
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-muted-foreground">
        <Icono className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {etiqueta}
        </p>
        <p className="mt-1 break-words text-sm font-medium leading-snug">
          {valor}
        </p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onEditar}
        className="shrink-0 px-2.5 text-muted-foreground hover:text-foreground"
        aria-label={`Editar ${etiqueta.toLowerCase()}`}
      >
        <Pencil className="size-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Editar</span>
      </Button>
    </div>
  );
}
