import { isLightColor } from "@/lib/format";
import { productImageUrl, type Product } from "@/lib/queries";
import { cn } from "@/lib/utils";

type TileProduct = Pick<Product, "name" | "color_name" | "tile_color" | "image_path">;

// The product photo, or until the owner uploads one, a color tile with the name.
export function ProductTile({
  product,
  className,
  priority = false,
  large = false,
  compact = false,
}: {
  product: TileProduct;
  className?: string;
  priority?: boolean;
  large?: boolean;
  compact?: boolean;
}) {
  const image = productImageUrl(product.image_path);
  if (image) {
    return (
      <div className={cn("overflow-hidden rounded-3xl bg-muted", className)}>
        <img
          src={image}
          alt={product.name}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }
  const light = isLightColor(product.tile_color);
  return (
    <div
      className={cn("relative flex items-end overflow-hidden rounded-3xl", className)}
      style={{ backgroundColor: product.tile_color, color: light ? "var(--plum)" : "var(--cream)" }}
    >
      <span
        aria-hidden="true"
        className="absolute -right-[20%] -top-[25%] h-[75%] w-[75%] rounded-full bg-gloss/25 blur-2xl"
      />
      <span
        aria-hidden="true"
        className="absolute -bottom-[30%] -left-[20%] h-[60%] w-[60%] rounded-full bg-shade/15 blur-2xl"
      />
      <div className={cn("relative", large ? "p-7 sm:p-10" : compact ? "p-2.5" : "p-4 sm:p-5")}>
        {!compact && (
          <p className={cn("font-medium uppercase tracking-widest opacity-70", large ? "text-xs" : "text-[10px]")}>
            Owala FreeSip
          </p>
        )}
        <p className={cn("font-display font-semibold leading-tight", large ? "text-4xl sm:text-5xl" : compact ? "text-sm" : "text-xl sm:text-2xl")}>
          {product.color_name}
        </p>
      </div>
    </div>
  );
}
