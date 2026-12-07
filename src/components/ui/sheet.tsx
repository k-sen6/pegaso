"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "cn";
import { quitarOverlay, registrarOverlay } from "@/lib/overlays";

type Lado = "right" | "bottom";

type SheetProps = {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  descripcion?: string;
  children: ReactNode;
  footer?: ReactNode;
  lado?: Lado;
  className?: string;
};

const ENFOCABLES =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Sheet({
  abierto,
  onCerrar,
  titulo,
  descripcion,
  children,
  footer,
  lado = "right",
  className,
}: SheetProps) {
  const id = useId();
  const tituloId = `${id}-titulo`;
  const descripcionId = `${id}-descripcion`;
  const panelRef = useRef<HTMLDivElement>(null);
  const cerrarRef = useRef<HTMLButtonElement>(null);
  const onCerrarRef = useRef(onCerrar);
  const [montado, setMontado] = useState(abierto);
  const [visible, setVisible] = useState(false);

  onCerrarRef.current = onCerrar;

  useEffect(() => {
    if (abierto) {
      setMontado(true);
      const frame = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(frame);
    }

    setVisible(false);
    const timer = window.setTimeout(() => setMontado(false), 220);
    return () => window.clearTimeout(timer);
  }, [abierto]);

  useEffect(() => {
    if (!abierto) return;
    registrarOverlay({
      id,
      cerrar: () => onCerrarRef.current(),
    });
    return () => quitarOverlay(id);
  }, [abierto, id]);

  useEffect(() => {
    if (!abierto || !montado) return;

    const anterior = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const frame = requestAnimationFrame(() => {
      const primerEnfoque =
        cerrarRef.current ??
        panelRef.current?.querySelector<HTMLElement>(ENFOCABLES) ??
        panelRef.current;
      primerEnfoque?.focus({ preventScroll: true });
    });

    function alTeclear(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCerrarRef.current();
        return;
      }

      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const enfoques = Array.from(panel.querySelectorAll<HTMLElement>(ENFOCABLES)).filter(
        (elemento) => !elemento.hasAttribute("disabled") && elemento.offsetParent !== null
      );
      if (enfoques.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }

      const primero = enfoques[0];
      const ultimo = enfoques[enfoques.length - 1];
      const activo = document.activeElement;

      if (event.shiftKey && (activo === primero || activo === panel)) {
        event.preventDefault();
        ultimo.focus();
      } else if (!event.shiftKey && activo === ultimo) {
        event.preventDefault();
        primero.focus();
      }
    }

    window.addEventListener("keydown", alTeclear);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", alTeclear);
      document.body.style.overflow = overflow;
      anterior?.focus?.({ preventScroll: true });
    };
  }, [abierto, montado]);

  if (!montado || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[100]">
      <button
        type="button"
        tabIndex={-1}
        aria-label={`Cerrar ${titulo}`}
        onClick={() => onCerrarRef.current()}
        className={cn(
          "absolute inset-0 bg-overlay transition-opacity duration-200 supports-[backdrop-filter]:backdrop-blur-[2px]",
          visible ? "opacity-100" : "opacity-0"
        )}
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        aria-describedby={descripcion ? descripcionId : undefined}
        tabIndex={-1}
        data-state={visible ? "abierto" : "cerrado"}
        className={cn(
          "absolute flex flex-col overflow-hidden border-border-subtle bg-card outline-none transition-transform duration-200 ease-out will-change-transform supports-[backdrop-filter]:bg-card/[0.92] supports-[backdrop-filter]:backdrop-blur-2xl",
          lado === "right"
            ? "inset-y-0 right-0 w-[min(88vw,24rem)] rounded-l-[2rem] border-l"
            : "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-[2rem] border-t",
          visible
            ? "translate-x-0 translate-y-0"
            : lado === "right"
              ? "translate-x-full"
              : "translate-y-full",
          className
        )}
        onPointerDown={(event) => event.stopPropagation()}
      >
        {lado === "bottom" && (
          <div className="flex shrink-0 justify-center pt-2.5" aria-hidden="true">
            <span className="h-1.5 w-10 rounded-full bg-border" />
          </div>
        )}
        <div
          className={cn(
            "flex shrink-0 items-start justify-between gap-4 border-b border-border-subtle bg-card px-5 pb-4 supports-[backdrop-filter]:bg-card/80 supports-[backdrop-filter]:backdrop-blur-xl",
            lado === "right" && "pt-[calc(env(safe-area-inset-top)+1.15rem)]"
          )}
        >
          <div className="min-w-0">
            <h2 id={tituloId} className="text-lg font-semibold tracking-[-0.02em]">
              {titulo}
            </h2>
            {descripcion && (
              <p id={descripcionId} className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {descripcion}
              </p>
            )}
          </div>
          <button
            ref={cerrarRef}
            data-sheet-close
            type="button"
            onClick={() => onCerrarRef.current()}
            aria-label={`Cerrar ${titulo}`}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div
          className={cn(
            "min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5",
            lado === "right" && "pb-[calc(env(safe-area-inset-bottom)+1.25rem)]"
          )}
        >
          {children}
        </div>

        {footer && (
          <div className="shrink-0 border-t border-border-subtle bg-card px-5 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-4 supports-[backdrop-filter]:bg-card/80 supports-[backdrop-filter]:backdrop-blur-xl">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
