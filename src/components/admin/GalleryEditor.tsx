import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { fileExtension, imageFileError } from "@/lib/checkout-schema";
import { productImageUrl, type Product } from "@/lib/queries";

export function GalleryEditor({ product }: { product: Product }) {
  const [paths, setPaths] = useState(product.gallery_paths ?? []);
  const [files, setFiles] = useState<File[]>([]);
  const q = useQueryClient();
  const save = useMutation({mutationFn: async () => {
    const uploaded: string[] = [];
    for (const f of files) {
      const error = imageFileError(f); if (error) throw new Error(error);
      const path = `${crypto.randomUUID()}.${fileExtension(f)}`;
      const result = await supabase.storage.from("product-images").upload(path, f, { contentType: f.type });
      if (result.error) throw new Error(result.error.message);
      uploaded.push(path);
    }
    const { error } = await supabase.from("products").update({gallery_paths: [...paths, ...uploaded]}).eq("id", product.id);
    if (error) throw new Error(error.message);
  }, onSuccess: async () => { setFiles([]); await q.invalidateQueries({queryKey:["products"]}); toast.success("Gallery saved"); },
  onError: e => toast.error(e.message)});
  return <details className="mt-2"><summary className="cursor-pointer text-sm">Manage gallery</summary>
    <div className="space-y-3 py-3">
      <p className="text-xs">The main photo is managed in Edit. Additional photos appear in the product gallery.</p>
      <div className="flex flex-wrap gap-2">{paths.map((p,i) => <div key={p} className="space-y-1">
        <img src={productImageUrl(p)!} alt={`Gallery ${i+1}`} className="h-20 w-16 rounded object-cover"/>
        <Button size="sm" variant="outline" onClick={() => setPaths(paths.filter(x=>x!==p))}>Remove</Button>
        {i>0 && <Button size="sm" variant="ghost" onClick={() => { const a=[...paths]; [a[i-1],a[i]]=[a[i],a[i-1]]; setPaths(a); }}>Move up</Button>}
      </div>)}</div>
      <Input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={e=>setFiles(Array.from(e.target.files ?? []))}/>
      <Button disabled={save.isPending} onClick={()=>save.mutate()}>Save gallery</Button>
    </div>
  </details>;
}
