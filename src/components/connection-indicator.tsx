"use client";

import { Wifi, WifiOff } from "lucide-react";
import { useRed } from "@/store/red";
import { cn } from "cn";

export function ConnectionIndicator({ className }: { className?: string }) {
  const online = useRed();
  const Icono = online ? Wifi : WifiOff;

  return (
    <span
      role="status"
      className={cn(
        "inline-flex items-center gap-1.5 px-1 text-xs text-muted-foreground",
        className
      )}
    >
      <Icono className={cn("size-3.5", !online && "text-warning")} aria-hidden="true" />
      {online ? "En línea" : "Sin conexión"}
    </span>
  );
}
