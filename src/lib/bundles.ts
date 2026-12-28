import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
export type Bundle = Tables<'bundles'>;
export type BundleLine = { bundleId: string; quantity: number };
export const bundlesQuery = queryOptions({
  queryKey: ['bundles', 'active'],
  queryFn: async (): Promise<Bundle[]> => {
    const { data, error } = await supabase.from('bundles').select('*').eq('is_active', true);
    if (error) throw new Error(error.message);
    return data;
  },
  staleTime: 15_000,
});
export function isLiveBundle(b: Bundle, now = Date.now()) {
  return b.is_active && now >= Date.parse(b.starts_at) && now <= Date.parse(b.ends_at) &&
    (b.quantity_total === null || b.quantity_sold < b.quantity_total);
}
export function bundleTotals(base: { subtotal:number; total:number; deliveryFee:number }, lines: BundleLine[], bundles: Bundle[]) {
  const resolved = lines.map(l => ({ ...l, bundle: bundles.find(b => b.id === l.bundleId) }));
  const blocked = resolved.some(l => !l.bundle || !isLiveBundle(l.bundle) || (l.bundle.quantity_total !== null && l.quantity > l.bundle.quantity_total - l.bundle.quantity_sold));
  const amount = resolved.reduce((s,l) => s + (l.bundle?.price_egp ?? 0)*l.quantity, 0);
  const free = resolved.some(l => l.bundle?.free_shipping && isLiveBundle(l.bundle));
  return { resolved, blocked, amount, subtotal:base.subtotal+amount, deliveryFee:free?0:base.deliveryFee, total:base.total+amount-(free?base.deliveryFee:0) };
}
