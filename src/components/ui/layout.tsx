import Link from "next/link";
import { cn } from "cn";

export function Container({
  children,
  className,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={cn("mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8", className)}
      style={style}
    >
      {children}
    </div>
  );
}

export function Section({
  children,
  className,
  bordered = true,
}: {
  children: React.ReactNode;
  className?: string;
  bordered?: boolean;
}) {
  return (
    <section className={cn("py-14 sm:py-20", bordered && "border-t border-border-subtle", className)}>
      <Container>{children}</Container>
    </section>
  );
}

export function SectionHeader({
  title,
  description,
  href,
  hrefLabel = "Ver todo",
  action,
  className,
}: {
  title: string;
  description?: string;
  href?: string;
  hrefLabel?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="max-w-2xl">
        <h2 className="text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">{title}</h2>
        {description && (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {description}
          </p>
        )}
      </div>
      {(href || action) && (
        <div className="flex flex-wrap items-center gap-3">
          {href && (
            <Link
              href={href}
              className="text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              {hrefLabel}
            </Link>
          )}
          {action}
        </div>
      )}
    </div>
  );
}
