import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Price } from "@/components/site/Price";
import { ProductCard } from "@/components/site/ProductCard";
import { ProductGallery } from "@/components/site/ProductGallery";
import { ProductReviews } from "@/components/site/ProductReviews";
import { Button } from "@/components/ui/button";
import { MAX_QUANTITY, useBag } from "@/lib/bag";
import { formatEGP, sizeLabel } from "@/lib/format";
import { productQuery, productsQuery } from "@/lib/queries";
import { useSettings } from "@/lib/settings-context";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/product/$slug")({
  loader: async ({ context, params }) => {
    const product = await context.queryClient.ensureQueryData(productQuery(params.slug));
    if (!product) throw notFound();
    const all = await context.queryClient.ensureQueryData(productsQuery);
    return { product, others: all.filter((p) => p.id !== product.id) };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Bottle not found — SIPORA" }, { name: "robots", content: "noindex" }] };
    }
    const { product } = loaderData;
    const sizes = [...product.sizes_ml].sort((a, b) => b - a).map(sizeLabel).join(" or ");
    const description = `${product.name} in ${sizes}, ${formatEGP(product.price_egp)}. Order online from SIPORA in Cairo, Egypt. Cash on delivery or Instapay.`;
    return {
      meta: [
        { title: `${product.name} — SIPORA` },
        { name: "description", content: description },
        { property: "og:title", content: `${product.name} — SIPORA` },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <h1 className="text-3xl font-semibold">We could not find that bottle</h1>
      <p className="mt-2 text-muted-foreground">It may have been removed from the shop.</p>
      <Button asChild className="mt-6">
        <Link to="/discover">See all bottles</Link>
      </Button>
    </div>
  ),
  errorComponent: () => (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <h1 className="text-3xl font-semibold">This bottle did not load</h1>
      <p className="mt-2 text-muted-foreground">Please check your connection and try again.</p>
      <Button asChild className="mt-6">
        <Link to="/discover">Back to Discover</Link>
      </Button>
    </div>
  ),
  component: ProductPage,
});

function ProductPage() {
  const { product, others } = Route.useLoaderData();
  const settings = useSettings();
  const bag = useBag();
  const sizes = [...product.sizes_ml].sort((a, b) => b - a);
  const [size, setSize] = useState<number | null>(sizes.length === 1 ? (sizes[0] ?? null) : null);
  const [quantity, setQuantity] = useState(1);
  const [sizeMissing, setSizeMissing] = useState(false);

  const addToBag = () => {
    if (size === null) {
      setSizeMissing(true);
      return;
    }
    bag.add(product.id, size, quantity);
    toast.success(`${product.color_name}, ${sizeLabel(size)} is in your bag`);
    setQuantity(1);
  };

  return (
    <div className="mx-auto max-w-6xl animate-rise px-5 pt-8 md:pt-12">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link to="/discover" className="underline-offset-4 hover:underline">
          Discover
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="text-foreground">{product.color_name}</span>
      </nav>

      <div className="mt-5 grid gap-8 md:grid-cols-2 md:gap-12">
        <ProductGallery key={product.id} product={product} />

        <div>
          <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">{product.name}</h1>
          <Price price={product.price_egp} oldPrice={product.old_price_egp} className="mt-4 text-2xl" />
          <p className={cn("mt-3 inline-flex items-center gap-1.5 text-sm font-medium", product.is_available ? "text-aqua" : "text-destructive")}>
            {product.is_available ? (
              <>
                <Check className="size-4" /> Available
              </>
            ) : (
              "Not available right now"
            )}
          </p>

          {product.description.trim() !== "" && (
            <p className="mt-5 whitespace-pre-line text-muted-foreground">{product.description}</p>
          )}

          <fieldset className="mt-8">
            <legend className="text-sm font-semibold">Choose a size</legend>
            <div className="mt-3 flex flex-wrap gap-3">
              {sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={size === s}
                  onClick={() => {
                    setSize(s);
                    setSizeMissing(false);
                  }}
                  className={cn(
                    "inline-flex h-13 min-w-28 cursor-pointer items-center justify-center px-6 text-base font-semibold",
                    size === s ? "drop text-plum [--drop-color:var(--salmon)]" : "drop-glass",
                  )}
                >
                  {sizeLabel(s)}
                </button>
              ))}
            </div>
            {sizeMissing && (
              <p role="alert" className="mt-2 text-sm text-destructive">
                Please choose a size first.
              </p>
            )}
          </fieldset>

          <div className="mt-6">
            <p className="text-sm font-semibold">How many?</p>
            <div className="mt-3 inline-flex items-center gap-2 rounded-full border bg-card p-1.5">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="One less"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Minus />
              </Button>
              <span className="w-8 text-center text-base font-semibold" aria-live="polite">
                {quantity}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="One more"
                disabled={quantity >= MAX_QUANTITY}
                onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
              >
                <Plus />
              </Button>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button type="button" size="lg" className="flex-1 sm:flex-none" disabled={!product.is_available} onClick={addToBag}>
              <ShoppingBag /> Add to bag
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/bag">View bag{bag.count > 0 ? ` (${bag.count})` : ""}</Link>
            </Button>
          </div>

          <ul className="mt-8 space-y-2 rounded-3xl border bg-card p-5 text-sm text-muted-foreground">
            <li>Delivery fee: {formatEGP(settings.delivery_fee_egp)} per order.</li>
            <li>Pay cash on delivery or by Instapay.</li>
            <li>Sold by SIPORA, an independent store in Cairo.</li>
          </ul>
        </div>
      </div>

      <ProductReviews productId={product.id} />
      {others.length > 0 && (
        <section className="pt-16">
          <h2 className="text-3xl font-semibold">More colors</h2>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4">
            {others.slice(0, 4).map((other) => (
              <ProductCard key={other.id} product={other} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
