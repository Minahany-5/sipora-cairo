import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function ReviewsTab(){
 const q=useQueryClient();
 const list=useQuery({queryKey:["reviews","admin"],queryFn:async()=>{
  const {data,error}=await supabase.from("product_reviews").select("*").order("created_at",{ascending:false});
  if(error)throw new Error(error.message); return data;
 }});
 const moderate=useMutation({mutationFn:async({id,approved}:{id:string;approved:boolean})=>{
  const {error}=await supabase.from("product_reviews").update({approved}).eq("id",id); if(error)throw new Error(error.message);
 },onSuccess:()=>q.invalidateQueries({queryKey:["reviews"]}),onError:e=>toast.error(e.message)});
 if(list.isPending)return <p>Loading reviews…</p>;
 if(list.error)return <p role="alert">{list.error.message}</p>;
 return <div className="space-y-3">{list.data.length===0 && <p>No reviews yet.</p>}
 {list.data.map(r=><article key={r.id} className="space-y-2 rounded-2xl border p-4">
  <p>Product: {r.product_id}</p><p>{r.rating} / 5 · {r.approved?"Published":"Pending"}</p>
  <p className="whitespace-pre-wrap">{r.comment}</p>
  <Button disabled={moderate.isPending} onClick={()=>moderate.mutate({id:r.id,approved:!r.approved})}>{r.approved?"Hide":"Approve"}</Button>
 </article>)}</div>;
}
