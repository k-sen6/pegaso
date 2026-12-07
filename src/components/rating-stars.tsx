import { Star } from "lucide-react";
import { cn } from "cn";

export function RatingStars({
  valor,
  className,
  size = "sm",
}: {
  valor: number;
  className?: string;
  size?: "sm" | "md";
}) {
  const estrellas = Math.round(Math.min(5, Math.max(0, valor)));
  return (
    <span
      role="img"
      aria-label={`${valor.toFixed(1)} de 5 estrellas`}
      className={cn("inline-flex items-center gap-0.5 text-warning", className)}
    >
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          aria-hidden="true"
          className={cn(
            size === "md" ? "size-4" : "size-3",
            i < estrellas ? "fill-current" : "text-border"
          )}
        />
      ))}
    </span>
  );
}
