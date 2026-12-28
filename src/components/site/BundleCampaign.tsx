import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { bundlesQuery, isLiveBundle } from '@/lib/bundles';
import { useBag } from '@/lib/bag';
import { productImageUrl } from '@/lib/queries';
import { formatEGP } from '@/lib/format';
import { useEffect, useState } from 'react';

export function BundleCampaign() {
  const { data } = useQuery(bundlesQuery);
  const bag = useBag();
  const navigate = useNavigate();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const live = (data ?? []).filter(bundle => isLiveBundle(bundle, now));

  if (live.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 pt-6 sm:pt-8" aria-label="Special bundles">
      <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-5 lg:grid-cols-3">
        {live.map(bundle => {
          const soldOut = bundle.quantity_total !== null &&
            (bag.bundles.find(line => line.bundleId === bundle.id)?.quantity ?? 0) >=
              bundle.quantity_total - bundle.quantity_sold;
          const image = bundle.slug === 'year-end-bundle-drop' && bundle.image_path === 'bundle-year-end-2026.webp'
            ? '/bundle-year-end-2026.jpg'
            : (productImageUrl(bundle.image_path) ?? '/bundle-year-end-2026.jpg');

          return (
            <article
              key={bundle.id}
              className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-amber-200/30 bg-[#390e1c] text-[#fff0d1] shadow-sm"
              aria-label={bundle.name}
            >
              {(bundle.image_path || bundle.slug === 'year-end-bundle-drop') && (
                <div className="aspect-[4/3] w-full overflow-hidden bg-black/10">
                  <img
                    src={image}
                    alt={bundle.name}
                    className="h-full w-full object-cover"
                    width={800}
                    height={600}
                    loading="lazy"
                  />
                </div>
              )}

              <div className="flex flex-1 flex-col gap-2 p-3 sm:gap-3 sm:p-5">
                <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-amber-200 sm:text-[10px] sm:tracking-[0.18em]">
                  Limited-time offer
                </p>
                <h2 className="font-display text-lg leading-tight sm:text-2xl">
                  {bundle.name}
                </h2>
                <p className="text-xs leading-relaxed text-amber-50/90 sm:text-sm">
                  {bundle.tagline}
                </p>
                <p className="mt-1 text-xl font-semibold sm:text-2xl">
                  {formatEGP(bundle.price_egp)}
                </p>
                {bundle.free_shipping && (
                  <p className="text-[10px] text-amber-100/90 sm:text-xs">
                    Free shipping · Limited stock
                  </p>
                )}
                <p className="text-[10px] text-amber-100/70 sm:text-xs">
                  Ends {new Intl.DateTimeFormat('en-GB', {
                    timeZone: 'Africa/Cairo',
                    dateStyle: 'long',
                  }).format(new Date(bundle.ends_at))}
                </p>
                <Button
                  size="sm"
                  className="mt-auto w-full whitespace-normal bg-[#f3d49b] px-2 text-xs text-[#390e1c] hover:bg-[#ffe4b5] sm:h-10 sm:text-sm"
                  disabled={!bag.ready || soldOut}
                  onClick={() => {
                    bag.addBundle(bundle.id);
                    void navigate({ to: '/bag' });
                  }}
                >
                  Add bundle to bag
                </Button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
