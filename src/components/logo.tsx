/* eslint-disable @next/next/no-img-element */
import { cn } from "cn";
import { rutaLocal } from "@/lib/base";

/**
 * Marca de Pegaso: caballo alado sobre loseta, con variante clara para el tema
 * claro y oscura para el tema oscuro. Los PNG viven en public/brand.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <img
        src={rutaLocal("/brand/pegaso-claro.png")}
        alt=""
        aria-hidden="true"
        width={36}
        height={36}
        decoding="async"
        className="size-9 shrink-0 rounded-xl ring-1 ring-black/5 dark:hidden"
      />
      <img
        src={rutaLocal("/brand/pegaso-oscuro.png")}
        alt=""
        aria-hidden="true"
        width={36}
        height={36}
        decoding="async"
        className="hidden size-9 shrink-0 rounded-xl ring-1 ring-white/10 dark:block"
      />
      <span className="flex flex-col leading-none">
        <span className="text-lg font-semibold tracking-tight">Pegaso</span>
        <span className="text-[10px] font-medium tracking-[0.12em] text-muted-foreground">
          Que tu negocio vuele
        </span>
      </span>
    </span>
  );
}
