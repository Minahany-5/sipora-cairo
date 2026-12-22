import { cn } from "@/lib/utils";

export function DropMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 40" aria-hidden="true" className={cn("h-7 w-auto", className)}>
      <path d="M16 1c8.5 10.5 14 18 14 25.5a14 14 0 0 1-28 0C2 19 7.5 11.5 16 1z" className="fill-salmon" />
      <path
        d="M9.5 26c0-4.5 2.2-8 4.5-11"
        fill="none"
        strokeWidth="2.6"
        strokeLinecap="round"
        className="stroke-cream opacity-80"
      />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <DropMark />
      <span className="font-display text-2xl font-semibold tracking-[0.14em]">SIPORA</span>
    </span>
  );
}
