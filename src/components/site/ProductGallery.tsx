import { useState } from "react";
import { ProductTile } from "@/components/site/ProductTile";
import { productImageUrl, type Product } from "@/lib/queries";

export function ProductGallery({ product }: { product: Product }) {
  const paths = [...new Set([product.image_path, ...product.gallery_paths].filter((p): p is string => !!p))];
  const [selected, setSelected] = useState(0);
  const path = paths[selected] ?? paths[0];
  return <div className="space-y-3 md:sticky md:top-24 md:self-start">
    {path ? <div className="aspect-[4/5] overflow-hidden rounded-3xl bg-muted shadow-soft">
      <img src={productImageUrl(path)!} alt={product.name} className="h-full w-full object-contain" />
    </div> : <ProductTile product={product} priority large className="aspect-[4/5] shadow-soft" />}
    {paths.length > 1 && <div className="flex flex-wrap gap-2" aria-label="Product photos">
      {paths.map((p, i) => <button key={p} type="button" aria-label={`View photo ${i+1}`} aria-pressed={i===selected}
        onClick={() => setSelected(i)} className={`h-20 w-16 overflow-hidden rounded-xl border-2 ${i===selected ? "border-primary" : "border-transparent"}`}>
        <img src={productImageUrl(p)!} alt="" className="h-full w-full object-cover" />
      </button>)}
    </div>}
  </div>;
}
