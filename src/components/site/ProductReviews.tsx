import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { lovable } from "@/integrations/lovable-client";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function ProductReviews({productId}:{productId:string}) {
  const {data:session} = lovable.auth.useSession();
  const uid = session?.user.id;
  const q=useQueryClient();
  const reviews=useQuery({queryKey:["reviews",productId,uid], queryFn:async()=>{
    const {data,error}=await supabase.from("product_reviews").select("*").eq("product_id",productId).order("created_at",{ascending:false});
    if(error) throw new Error(error.message); return data;
  }});
  const own=reviews.data?.find(r=>r.user_id===uid);
  const approved=reviews.data?.filter(r=>r.approved) ?? [];
  const [rating,setRating]=useState(5);
  const [comment,setComment]=useState("");
  const [editing,setEditing]=useState(false);
  const refresh=()=>q.invalidateQueries({queryKey:["reviews"]});
  const save=useMutation({mutationFn:async()=>{
    if(!uid) throw new Error("Please sign in");
    const result=own ? await supabase.from("product_reviews").update({rating,comment:comment.trim(),approved:false}).eq("id",own.id)
      : await supabase.from("product_reviews").insert({product_id:productId,user_id:uid,rating,comment:comment.trim()});
    if(result.error) throw new Error(result.error.message);
  },onSuccess:async()=>{setEditing(false); await refresh(); toast.success("Review submitted for approval");},onError:e=>toast.error(e.message)});
  const remove=useMutation({mutationFn:async()=>{if(!own)return; const {error}=await supabase.from("product_reviews").delete().eq("id",own.id); if(error)throw new Error(error.message);},onSuccess:refresh,onError:e=>toast.error(e.message)});
  return <section className="mt-14 space-y-4" aria-label="Product reviews">
    <h2 className="text-3xl font-semibold">Ratings & comments</h2>
    {reviews.isError ? <p role="alert">Reviews could not be loaded.</p> : <p>{approved.length ? `${(approved.reduce((s,r)=>s+r.rating,0)/approved.length).toFixed(1)} / 5` : "No ratings yet"} · {approved.length} reviews</p>}
    {uid ? <>
      {own && !editing && <div className="flex flex-wrap gap-2">
        <span>Your review: {own.approved ? "Published" : "Awaiting approval"}</span>
        <Button variant="outline" onClick={()=>{setRating(own.rating);setComment(own.comment);setEditing(true);}}>Edit</Button>
        <Button variant="outline" disabled={remove.isPending} onClick={()=>remove.mutate()}>Delete</Button>
      </div>}
      {(!own || editing) && <div className="space-y-3 rounded-2xl border p-4">
        <p>Rate this product</p>
        <div className="flex gap-1">{[1,2,3,4,5].map(n=><button type="button" key={n} aria-label={`${n} stars`} aria-pressed={rating===n} onClick={()=>setRating(n)} className="text-2xl">{n<=rating?"★":"☆"}</button>)}</div>
        <Textarea maxLength={1000} value={comment} onChange={e=>setComment(e.target.value)} placeholder="Write a comment (optional)" />
        <Button disabled={save.isPending} onClick={()=>save.mutate()}>Submit review</Button>
        {editing && <Button variant="ghost" onClick={()=>setEditing(false)}>Cancel</Button>}
      </div>}
    </> : <p className="text-muted-foreground">Sign in to leave a rating and comment.</p>}
    {approved.map(r=><article key={r.id} className="rounded-2xl border p-4"><p aria-label={`${r.rating} out of 5 stars`}>{"★".repeat(r.rating)}{"☆".repeat(5-r.rating)}</p><p className="whitespace-pre-wrap">{r.comment}</p></article>)}
  </section>;
}
