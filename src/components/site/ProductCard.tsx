import { Link } from "@tanstack/react-router";

import { Price } from "@/components/site/Price";
import { ProductTile } from "@/components/site/ProductTile";
import { sizeLabel } from "@/lib/format";
import type { Product } from "@/lib/queries";

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  return (
    <Link
      to="/product/$slug"
      params={{ slug: product.slug }}
      className="group block rounded-3xl focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/60"
    >
      <ProductTile
        product={product}
        priority={priority}
        className="aspect-[4/5] shadow-soft transition-transform duration-500 ease-out group-hover:-translate-y-1.5"
      />
      <div className="px-1 pt-3">
        <h3 className="font-sans text-sm font-semibold leading-snug tracking-normal sm:text-base">{product.name}</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {[...product.sizes_ml].sort((a, b) => b - a).map(sizeLabel).join(" · ")}
        </p>
        <Price price={product.price_egp} oldPrice={product.old_price_egp} className="mt-1 text-sm" />
        {!product.is_available && <p className="mt-1 text-xs font-medium text-destructive">Not available right now</p>}
      </div>
    </Link>
  );
}
