import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Bundle } from '@/lib/bundles';
import { formatEGP } from '@/lib/format';

export function BundlesTab() {
  const q = useQueryClient();
  const list = useQuery({queryKey:['bundles','admin'], queryFn:async () => {
    const {data,error} = await supabase.from('bundles').select('*').order('created_at',{ascending:false});
    if(error) throw new Error(error.message); return data;
  }});
  const sales = useQuery({queryKey:['bundle-sales'],queryFn:async()=>{
    const {data,error}=await supabase.rpc('bundle_sales'); if(error) throw new Error(error.message); return data;
  }});
  const save=useMutation({mutationFn:async (b:Bundle)=>{
    const {error}=await supabase.from('bundles').update({name:b.name,tagline:b.tagline,price_egp:b.price_egp,free_shipping:b.free_shipping,is_active:b.is_active,ends_at:b.ends_at,quantity_total:b.quantity_total}).eq('id',b.id);
    if(error) throw new Error(error.message);
  },onSuccess:()=>{toast.success('Offer saved');void q.invalidateQueries({queryKey:['bundles']});},onError:e=>toast.error(e.message)});
  if(list.isPending) return <p>Loading offers…</p>;
  if(list.error) return <p role="alert">{list.error.message}</p>;
  return <div className="space-y-4">{list.data.map(b=><BundleEditor key={`${b.id}-${b.updated_at}`} initial={b} onSave={b=>save.mutate(b)} pending={save.isPending} sales={sales.data?.find(s=>s.bundle_id===b.id)} />)}</div>;
}
function BundleEditor({initial,onSave,pending,sales}:{initial:Bundle;onSave:(b:Bundle)=>void;pending:boolean;sales?:{units:number;revenue_egp:number}}){
  const [b,set]=useState(initial);
  return <div className="space-y-3 rounded-3xl border bg-card p-5">
    <h2 className="text-xl font-semibold">{initial.name}</h2>
    <p className="text-sm">Sales: {sales?.units ?? 0} · Revenue: {formatEGP(sales?.revenue_egp ?? 0)}</p>
    <label className="block">Name<Input value={b.name} onChange={e=>set({...b,name:e.target.value})}/></label>
    <label className="block">Description<Input value={b.tagline} onChange={e=>set({...b,tagline:e.target.value})}/></label>
    <label className="block">Price (EGP)<Input type="number" min={0} value={b.price_egp} onChange={e=>set({...b,price_egp:Number(e.target.value)})}/></label>
    <label className="block">Total quantity (blank = unlimited)<Input type="number" min={b.quantity_sold} value={b.quantity_total??''} onChange={e=>set({...b,quantity_total:e.target.value===''?null:Number(e.target.value)})}/></label>
    <label className="flex gap-2"><input type="checkbox" checked={b.is_active} onChange={e=>set({...b,is_active:e.target.checked})}/> Active</label>
    <label className="flex gap-2"><input type="checkbox" checked={b.free_shipping} onChange={e=>set({...b,free_shipping:e.target.checked})}/> Free shipping</label>
    <label className="block">Ends at (ISO timestamp with timezone)<Input value={b.ends_at} onChange={e=>set({...b,ends_at:e.target.value})}/></label>
    <Button disabled={pending || !b.name.trim() || !Number.isInteger(b.price_egp) || b.price_egp<0 || (b.quantity_total!==null && (!Number.isInteger(b.quantity_total)||b.quantity_total<b.quantity_sold)) || !Number.isFinite(Date.parse(b.ends_at))} onClick={()=>onSave(b)}>Save offer</Button>
  </div>;
}
