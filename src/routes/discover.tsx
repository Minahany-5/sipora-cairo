import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, X } from "lucide-react";

import { PageShell } from "@/components/site/PageShell";
import { ProductCard } from "@/components/site/ProductCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { sizeLabel } from "@/lib/format";
import { productsQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

type DiscoverSearch = { q?: string; color?: string; size?: number };

const DESCRIPTION =
  "Browse every Owala FreeSip color at SIPORA. Search, filter by color and size (900 ml or 710 ml), and order online in Cairo.";

export const Route = createFileRoute("/discover")({
  validateSearch: (search: Record<string, unknown>): DiscoverSearch => {
    const q = typeof search["q"] === "string" ? search["q"].slice(0, 80) : "";
    const color = typeof search["color"] === "string" ? search["color"].slice(0, 60) : "";
    const size = Number(search["size"]);
    return {
      ...(q ? { q } : {}),
      ...(color ? { color } : {}),
      ...(Number.isInteger(size) && size > 0 ? { size } : {}),
    };
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(productsQuery),
  head: () => ({
    meta: [
      { title: "Discover Owala FreeSip bottles — SIPORA" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Discover Owala FreeSip bottles — SIPORA" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Discover,
});

const chip =
  "inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 px-4 text-sm font-semibold transition-colors";

function Discover() {
  const products = Route.useLoaderData();
  const { q = "", color, size } = Route.useSearch();
  const navigate = Route.useNavigate();

  const colors = products.map((p) => ({ name: p.color_name, hex: p.tile_color }));
  const sizes = [...new Set(products.flatMap((p) => p.sizes_ml))].sort((a, b) => b - a);

  const term = q.trim().toLowerCase();
  const results = products.filter(
    (p) =>
      (term === "" || p.name.toLowerCase().includes(term) || p.color_name.toLowerCase().includes(term)) &&
      (color === undefined || p.color_name === color) &&
      (size === undefined || p.sizes_ml.includes(size)),
  );
  const filtered = term !== "" || color !== undefined || size !== undefined;

  const update = (patch: DiscoverSearch) => {
    void navigate({
      to: ".",
      replace: true,
      resetScroll: false,
      search: (prev) => {
        const next = { ...prev, ...patch };
        return {
          ...(next.q ? { q: next.q } : {}),
          ...(next.color ? { color: next.color } : {}),
          ...(next.size ? { size: next.size } : {}),
        };
      },
    });
  };

  return (
    <PageShell title="Discover" intro="Every color we have. Search, or narrow it down by color and size.">
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={q}
          onChange={(event) => update({ q: event.target.value })}
          placeholder="Search bottles"
          aria-label="Search bottles"
          className="h-12 rounded-full bg-card pl-11 text-base"
        />
      </div>

      <div className="mt-6 space-y-4">
        <div role="group" aria-label="Filter by color">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Color</p>
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
            <button
              type="button"
              aria-pressed={color === undefined}
              onClick={() => update({ color: "" })}
              className={cn(chip, color === undefined ? "drop text-primary-foreground [--drop-color:var(--primary)]" : "drop-glass")}
            >
              All colors
            </button>
            {colors.map((c) => (
              <button
                key={c.name}
                type="button"
                aria-pressed={color === c.name}
                onClick={() => update({ color: color === c.name ? "" : c.name })}
                className={cn(chip, color === c.name ? "drop text-primary-foreground [--drop-color:var(--primary)]" : "drop-glass")}
              >
                <span
                  aria-hidden="true"
                  className="h-4 w-4 rounded-full ring-1 ring-foreground/15"
                  style={{ backgroundColor: c.hex }}
                />
                {c.name}
              </button>
            ))}
          </div>
        </div>
        <div role="group" aria-label="Filter by size">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Size</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={size === undefined}
              onClick={() => update({ size: 0 })}
              className={cn(chip, size === undefined ? "drop text-primary-foreground [--drop-color:var(--primary)]" : "drop-glass")}
            >
              All sizes
            </button>
            {sizes.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={size === s}
                onClick={() => update({ size: size === s ? 0 : s })}
                className={cn(chip, size === s ? "drop text-primary-foreground [--drop-color:var(--primary)]" : "drop-glass")}
              >
                {sizeLabel(s)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-8 text-sm text-muted-foreground" aria-live="polite">
        {results.length} {results.length === 1 ? "bottle" : "bottles"}
      </p>

      {results.length === 0 ? (
        <div className="mt-4 rounded-3xl border bg-card p-10 text-center">
          <p className="font-display text-2xl">No bottles match</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {filtered ? "Try another color or size, or clear the filters." : "No bottles are listed right now."}
          </p>
          {filtered && (
            <Button asChild variant="outline" className="mt-5">
              <Link to="/discover">
                <X /> Clear filters
              </Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3">
          {results.map((product, index) => (
            <ProductCard key={product.id} product={product} priority={index < 2} />
          ))}
        </div>
      )}
    </PageShell>
  );
}
