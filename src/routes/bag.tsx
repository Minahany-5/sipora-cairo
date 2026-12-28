import { bundlesQuery, bundleTotals } from "@/lib/bundles";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, Trash2 } from "lucide-react";

import { Loader } from "@/components/site/Loader";
import { LoyaltyCard } from "@/components/site/LoyaltyCard";
import { Card, PageShell } from "@/components/site/PageShell";
import { ProductTile } from "@/components/site/ProductTile";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable-client";
import { MAX_QUANTITY, useBag } from "@/lib/bag";
import { resolveLines } from "@/lib/bag-lines";
import { formatEGP, sizeLabel } from "@/lib/format";
import { computeTotals } from "@/lib/pricing";
import { productImageUrl, priorOrdersQuery, productsQuery } from "@/lib/queries";
import { useSettings } from "@/lib/settings-context";

export const Route = createFileRoute("/bag")({
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery),
  head: () => ({
    meta: [
      { title: "Your bag — SIPORA" },
      { name: "description", content: "Review the Owala FreeSip bottles in your SIPORA bag before checkout." },
      { property: "og:title", content: "Your bag — SIPORA" },
      { property: "og:description", content: "Review the Owala FreeSip bottles in your SIPORA bag before checkout." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: BagPage,
});

function BagPage() {
  const products = Route.useLoaderData();
  const bag = useBag();
  const settings = useSettings();
  const { data: session } = lovable.auth.useSession();
  const userId = session?.user.id;
  const prior = useQuery({ ...priorOrdersQuery(userId ?? ""), enabled: !!userId });
  const priorOrders = userId && prior.data !== undefined ? prior.data : null;

  const bundleData = useQuery(bundlesQuery);
  if (!bag.ready) return <Loader label="Opening your bag…" />;

  const lines = resolveLines(bag.lines, products);
  const orderable = lines.filter((l) => l.orderable);
  const blocked = lines.some((l) => !l.orderable);
  const baseTotals = computeTotals({
    lines: orderable.map((l) => ({ unitPrice: l.product?.price_egp ?? 0, quantity: l.quantity })),
    priorOrders: priorOrders ?? 0,
    loyaltyDiscountPercent: settings.loyalty_discount_percent,
    deliveryFee: settings.delivery_fee_egp,
  });

  const bt = bundleTotals(baseTotals, bag.bundles, bundleData.data ?? []);
  const totals = { ...baseTotals, subtotal: bt.subtotal, deliveryFee: bt.deliveryFee, total: bt.total };
  const bundleBlocked = bag.bundles.length > 0 && (bundleData.isPending || bt.blocked);
  if (lines.length === 0 && bag.bundles.length === 0) {
    return (
      <PageShell title="Your bag">
        <div className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
          <Card className="text-center">
            <p className="font-display text-2xl">Your bag is empty</p>
            <p className="mt-2 text-sm text-muted-foreground">Pick a color and it will show up here.</p>
            <Button asChild className="mt-6">
              <Link to="/discover">Discover the colors</Link>
            </Button>
          </Card>
          <LoyaltyCard priorOrders={priorOrders} />
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell title="Your bag">
      <div className="grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-start">
        <ul className="space-y-3">
          {bt.resolved.map(line => <li key={line.bundleId} className="rounded-3xl border bg-card p-4">
            <div className="flex items-start gap-4">
              {line.bundle && (line.bundle.image_path || line.bundle.slug === "year-end-bundle-drop") && (
                <img src={line.bundle.slug === "year-end-bundle-drop" && line.bundle.image_path === "bundle-year-end-2026.webp" ? "/bundle-year-end-2026.jpg" : (productImageUrl(line.bundle.image_path) || "/bundle-year-end-2026.jpg")} alt={line.bundle.name} className="h-24 w-24 shrink-0 rounded-2xl object-contain bg-muted" loading="lazy" onError={(e) => { if (!e.currentTarget.src.endsWith("/bundle-year-end-2026.jpg")) e.currentTarget.src = "/bundle-year-end-2026.jpg"; }} />
              )}
              <div className="min-w-0">
                <p className="font-semibold">{line.bundle?.name ?? "Offer no longer available"}</p>
                <p className="text-sm text-muted-foreground">{line.bundle?.tagline} · {line.quantity} ×</p>
              </div>
            </div>
            {line.bundle && <p>{formatEGP(line.bundle.price_egp * line.quantity)}</p>}
            <div className="mt-2 flex gap-2"><Button variant="outline" size="sm" onClick={() => bag.setBundleQuantity(line.bundleId,line.quantity-1)}>−</Button><Button variant="outline" size="sm" disabled={line.quantity >= 20} onClick={() => bag.setBundleQuantity(line.bundleId,line.quantity+1)}>+</Button><Button variant="ghost" size="sm" onClick={() => bag.setBundleQuantity(line.bundleId,0)}>Remove</Button></div>
          </li>)}
          {lines.map((line) => (
            <li key={`${line.productId}-${line.sizeMl}`} className="flex gap-4 rounded-3xl border bg-card p-3">
              {line.product ? (
                <ProductTile product={line.product} compact className="h-28 w-24 shrink-0" />
              ) : (
                <div className="h-28 w-24 shrink-0 rounded-3xl bg-muted" />
              )}
              <div className="flex min-w-0 flex-1 flex-col py-1">
                <p className="truncate font-semibold">{line.product?.name ?? "This bottle is no longer in the shop"}</p>
                <p className="text-sm text-muted-foreground">{sizeLabel(line.sizeMl)}</p>
                {line.orderable && line.product ? (
                  <p className="text-sm font-medium">{formatEGP(line.product.price_egp * line.quantity)}</p>
                ) : (
                  <p className="text-sm font-medium text-destructive">Not available. Please remove it.</p>
                )}
                <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                  <div className="inline-flex items-center gap-1 rounded-full border p-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`One less ${line.product?.color_name ?? "bottle"}`}
                      disabled={line.quantity <= 1}
                      onClick={() => bag.setQuantity(line.productId, line.sizeMl, line.quantity - 1)}
                    >
                      <Minus />
                    </Button>
                    <span className="w-6 text-center text-sm font-semibold">{line.quantity}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`One more ${line.product?.color_name ?? "bottle"}`}
                      disabled={line.quantity >= MAX_QUANTITY}
                      onClick={() => bag.setQuantity(line.productId, line.sizeMl, line.quantity + 1)}
                    >
                      <Plus />
                    </Button>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${line.product?.name ?? "bottle"}`}
                    onClick={() => bag.remove(line.productId, line.sizeMl)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <div className="space-y-4 md:sticky md:top-24">
          <LoyaltyCard priorOrders={priorOrders} />
          <Card>
            <h2 className="text-2xl font-semibold">Summary</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Items</dt>
                <dd>{formatEGP(totals.subtotal)}</dd>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between text-aqua">
                  <dt>3rd order, {totals.discountPercent}% off</dt>
                  <dd>−{formatEGP(totals.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Delivery</dt>
                <dd>{formatEGP(totals.deliveryFee)}</dd>
              </div>
              <div className="flex justify-between border-t pt-3 text-base font-semibold">
                <dt>Total</dt>
                <dd>{formatEGP(totals.total)}</dd>
              </div>
            </dl>
            {(blocked || bundleBlocked) && (
              <p role="alert" className="mt-4 text-sm text-destructive">
                Remove unavailable items or reduce their quantity to continue.
              </p>
            )}
            {blocked || bundleBlocked || (orderable.length === 0 && bag.bundles.length === 0) ? (
              <Button size="lg" className="mt-5 w-full" disabled>
                Checkout
              </Button>
            ) : (
              <Button asChild size="lg" className="mt-5 w-full">
                <Link to="/checkout">Checkout</Link>
              </Button>
            )}
            <Button asChild variant="link" className="mt-2 w-full">
              <Link to="/discover">Keep looking</Link>
            </Button>
          </Card>
        </div>
      </div>
    </PageShell>
  );
}
