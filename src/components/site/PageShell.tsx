import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function PageShell({
  title,
  intro,
  children,
  className,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-6xl animate-rise px-5 pt-10 md:pt-14", className)}>
      <h1 className="text-4xl font-semibold sm:text-5xl">{title}</h1>
      {intro && <p className="mt-3 max-w-2xl text-base text-muted-foreground">{intro}</p>}
      <div className="mt-8">{children}</div>
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-3xl border bg-card p-5 shadow-soft sm:p-7", className)}>{children}</div>;
}
