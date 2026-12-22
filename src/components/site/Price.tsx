import { formatEGP } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Price({
  price,
  oldPrice,
  className,
}: {
  price: number;
  oldPrice: number | null;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2", className)}>
      <span className="font-semibold">{formatEGP(price)}</span>
      {oldPrice !== null && oldPrice > price && (
        <s className="text-[0.85em] text-muted-foreground">
          <span className="sr-only">Old price </span>
          {formatEGP(oldPrice)}
        </s>
      )}
    </span>
  );
}
