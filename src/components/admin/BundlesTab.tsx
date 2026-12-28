import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fileExtension, imageFileError } from "@/lib/checkout-schema";
import type { Bundle } from "@/lib/bundles";
import type { Product } from "@/lib/queries";

type Item = {product_id:string;size_ml:number};
type Draft = { id:string|null; name:string; tagline:string; price:number; free:boolean; active:boolean; start:string; end:string; quantity:number|null; image:string|null; extra:string; items:Item[] };
const fresh=():Draft=>({id:null,name:"",tagline:"",price:0,free:true,active:false,start:new Date().toISOString(),end:new Date(Date.now()+86400000*30).toISOString(),quantity:null,image:null,extra:"",items:[]});
const draftOf=(b:Bundle,items:Item[]):Draft=>({id:b.id,name:b.name,tagline:b.tagline,price:b.price_egp,free:b.free_shipping,active:b.is_active,start:b.starts_at,end:b.ends_at,quantity:b.quantity_total,image:b.image_path,extra:b.extra_items.join(", "),items});

export function BundlesTab(){
 const q=useQueryClient();
 const [draft,setDraft]=useState<Draft|null>(null);
 const [photo,setPhoto]=useState<File|null>(null);
 const bundles=useQuery({queryKey:["bundles","admin"],queryFn:async()=>{
  const {data,error}=await supabase.from("bundles").select("*").order("created_at",{ascending:false});
  if(error)throw new Error(error.message); return data;
 }});
 const products=useQuery({queryKey:["products","bundle-editor"],queryFn:async()=>{
  const {data,error}=await supabase.from("products").select("*").order("name");
  if(error)throw new Error(error.message); return data;
 }});
 const items=useQuery({queryKey:["bundle-items"],queryFn:async()=>{
  const {data,error}=await supabase.from("bundle_items").select("*");
  if(error)throw new Error(error.message); return data;
 }});
 const save=useMutation({mutationFn:async(d:Draft)=>{
  if(!d.name.trim() || !d.items.length || !Number.isInteger(d.price)||d.price<0 ||
    !Number.isFinite(Date.parse(d.start))||!Number.isFinite(Date.parse(d.end))||Date.parse(d.end)<=Date.parse(d.start)||
    (d.quantity!==null&&(!Number.isInteger(d.quantity)||d.quantity<0))) throw new Error("Check the offer details and select at least one product.");
  let image=d.image;
  if(photo){const problem=imageFileError(photo); if(problem)throw new Error(problem);
   image=`${crypto.randomUUID()}.${fileExtension(photo)}`;
   const {error}=await supabase.storage.from("product-images").upload(image,photo,{contentType:photo.type});
   if(error)throw new Error(error.message);
  }
  const {error}=await supabase.rpc("save_catalog_bundle",{_id:d.id,_name:d.name,_tagline:d.tagline,_price:d.price,_free:d.free,_active:d.active,_start:d.start,_end:d.end,_quantity:d.quantity,_image:image,_extra:d.extra.split(",").map(s=>s.trim()).filter(Boolean),_items:d.items});
  if(error)throw new Error(error.message);
 },onSuccess:async()=>{setDraft(null);setPhoto(null);await Promise.all([q.invalidateQueries({queryKey:["bundles"]}),q.invalidateQueries({queryKey:["bundle-items"]})]);toast.success("Offer saved");},onError:e=>toast.error(e.message)});
 if(bundles.isPending||products.isPending||items.isPending)return <p>Loading offers…</p>;
 if(bundles.error||products.error||items.error)return <p role="alert">Could not load offers or products.</p>;
 return <div className="space-y-4">
 <Button onClick={()=>{setPhoto(null);setDraft(fresh());}}>Create bundle</Button>
 {bundles.data.map(b=><div key={b.id} className="rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-2">
 <span>{b.name} · {b.price_egp} EGP · {b.is_active?"Active":"Inactive"}</span>
 <Button variant="outline" onClick={()=>{setPhoto(null);setDraft(draftOf(b,items.data.filter(i=>i.bundle_id===b.id).map(i=>({product_id:i.product_id,size_ml:i.size_ml}))));}}>Edit</Button></div>)}
 {draft && <div className="space-y-3 rounded-2xl border p-4">
 <h2 className="text-xl font-semibold">{draft.id?"Edit bundle":"New bundle"}</h2>
 <label className="block">Name<Input value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
 <label className="block">Description<Input value={draft.tagline} onChange={e=>setDraft({...draft,tagline:e.target.value})}/></label>
 <label className="block">Price (EGP)<Input type="number" min={0} value={draft.price} onChange={e=>setDraft({...draft,price:Number(e.target.value)})}/></label>
 <label className="block">Total quantity (blank = unlimited)<Input type="number" min={0} value={draft.quantity??""} onChange={e=>setDraft({...draft,quantity:e.target.value===""?null:Number(e.target.value)})}/></label>
 <label className="block">Start (ISO timestamp with timezone)<Input value={draft.start} onChange={e=>setDraft({...draft,start:e.target.value})}/></label>
 <label className="block">End (ISO timestamp with timezone)<Input value={draft.end} onChange={e=>setDraft({...draft,end:e.target.value})}/></label>
 <label className="block">Extra items (comma separated)<Input value={draft.extra} onChange={e=>setDraft({...draft,extra:e.target.value})}/></label>
 <label className="block">Campaign image<Input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setPhoto(e.target.files?.[0]??null)}/></label>
 {draft.image && <Button variant="outline" onClick={()=>setDraft({...draft,image:null})}>Remove image</Button>}
 <fieldset className="space-y-2"><legend>Included products (one size per product)</legend>
 {products.data.map(p=>{const item=draft.items.find(i=>i.product_id===p.id);return <div key={p.id} className="flex flex-wrap items-center gap-2">
 <label><input type="checkbox" checked={!!item} onChange={e=>setDraft({...draft,items:e.target.checked?[...draft.items,{product_id:p.id,size_ml:p.sizes_ml[0]}]:draft.items.filter(i=>i.product_id!==p.id)})}/> {p.name} · {p.color_name}</label>
 {item && <select aria-label="Size" value={item.size_ml} onChange={e=>setDraft({...draft,items:draft.items.map(i=>i.product_id===p.id?{...i,size_ml:Number(e.target.value)}:i)})}>{p.sizes_ml.map(s=><option key={s} value={s}>{s} ml</option>)}</select>}
 </div>})}</fieldset>
 <label className="block"><input type="checkbox" checked={draft.free} onChange={e=>setDraft({...draft,free:e.target.checked})}/> Free shipping</label>
 <label className="block"><input type="checkbox" checked={draft.active} onChange={e=>setDraft({...draft,active:e.target.checked})}/> Active</label>
 <Button disabled={save.isPending} onClick={()=>save.mutate(draft)}>Save bundle</Button>
 <Button variant="outline" onClick={()=>{setDraft(null);setPhoto(null);}}>Cancel</Button>
 </div>}
 </div>;
}
