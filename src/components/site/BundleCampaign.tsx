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
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 30000); return () => window.clearInterval(timer); }, []);
  const live = (data ?? []).filter(b => isLiveBundle(b, now));
  return <>{live.map(bundle => <section key={bundle.id} className="mx-auto max-w-6xl px-4 pt-8" aria-label={bundle.name}>
    <div className="overflow-hidden rounded-[2rem] border border-amber-200/30 bg-[#390e1c] text-[#fff0d1] md:grid md:grid-cols-2 md:items-center">
      {(bundle.image_path || bundle.slug === "year-end-bundle-drop") && <img src={bundle.slug === "year-end-bundle-drop" && bundle.image_path === "bundle-year-end-2026.webp" ? "/bundle-year-end-2026.jpg" : (productImageUrl(bundle.image_path) ?? "/bundle-year-end-2026.jpg")} alt={bundle.name} className="h-auto w-full" width={1024} height={1024} />}
      <div className="space-y-4 p-6 sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-200">Limited-time offer</p>
        <h2 className="font-display text-4xl sm:text-5xl">{bundle.name}</h2>
        <p className="text-lg">{bundle.tagline}</p>
        <p className="text-3xl font-semibold">{formatEGP(bundle.price_egp)}</p>
        {bundle.free_shipping && <p>Free shipping · Limited stock</p>}
        <p className="text-sm text-amber-100/80">Ends {new Intl.DateTimeFormat('en-GB', {timeZone:'Africa/Cairo', dateStyle:'long'}).format(new Date(bundle.ends_at))}</p>
        <Button size="lg" className="bg-[#f3d49b] text-[#390e1c] hover:bg-[#ffe4b5]" disabled={!bag.ready || (bundle.quantity_total !== null && (bag.bundles.find(l => l.bundleId === bundle.id)?.quantity ?? 0) >= bundle.quantity_total-bundle.quantity_sold)} onClick={() => { bag.addBundle(bundle.id); void navigate({to:'/bag'}); }}>Add bundle to bag</Button>
      </div>
    </div>
  </section>)}</>;
}
