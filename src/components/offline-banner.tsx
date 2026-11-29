"use client";

import { WifiOff } from "lucide-react";
import { useRed } from "@/store/red";

export function OfflineBanner() {
  const online = useRed();
  if (online) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-0 top-[env(safe-area-inset-top)] z-[70] flex items-center justify-center gap-2 border-b border-warning/30 bg-warning/15 px-4 py-1.5 text-xs font-medium text-warning backdrop-blur"
    >
      <WifiOff className="size-3.5" aria-hidden="true" />
      Sin conexión: mostrando datos guardados
    </div>
  );
}
