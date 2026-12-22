import type { BagLine } from "@/lib/bag";
import type { Product } from "@/lib/queries";

export type ResolvedLine = BagLine & {
  product: Product | null;
  // false when the bottle was hidden, marked unavailable or lost this size
  orderable: boolean;
};

export function resolveLines(lines: BagLine[], products: Product[]): ResolvedLine[] {
  return lines.map((line) => {
    const product = products.find((p) => p.id === line.productId) ?? null;
    const orderable = !!product && product.is_available && product.sizes_ml.includes(line.sizeMl);
    return { ...line, product, orderable };
  });
}
