"use client";

import { WifiOff } from "lucide-react";
import { useRed } from "@/store/red";

export function OfflineBanner() {
  const online = useRed();
  if (online) return null;

  return (
    <div
      role="status"
      className="fixed left-3 right-3 top-[calc(env(safe-area-inset-top)+0.5rem)] z-[70] mx-auto flex max-w-md items-center justify-center gap-2 rounded-full border border-warning/30 bg-warning/20 px-4 py-2 text-xs font-medium text-warning shadow-card backdrop-blur-xl"
    >
      <WifiOff className="size-3.5" aria-hidden="true" />
      Sin conexión: mostrando datos guardados
    </div>
  );
}
