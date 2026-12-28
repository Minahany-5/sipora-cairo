import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { Pencil, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { GalleryEditor } from "@/components/admin/GalleryEditor";
import { Loader } from "@/components/site/Loader";
import { Price } from "@/components/site/Price";
import { ProductTile } from "@/components/site/ProductTile";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { fileExtension, imageFileError } from "@/lib/checkout-schema";
import { sizeLabel } from "@/lib/format";
import type { Product } from "@/lib/queries";

type Draft = {
  id: string | null;
  name: string;
  color_name: string;
  tile_color: string;
  sizes: string;
  price: string;
  old_price: string;
  description: string;
  sort_order: string;
  is_visible: boolean;
  is_available: boolean;
  image_path: string | null;
};

const EMPTY: Draft = {
  id: null,
  name: "Owala FreeSip ",
  color_name: "",
  tile_color: "#CFE6D9",
  sizes: "900, 710",
  price: "850",
  old_price: "",
  description: "",
  sort_order: "0",
  is_visible: true,
  is_available: true,
  image_path: null,
};

function toDraft(p: Product): Draft {
  return {
    id: p.id,
    name: p.name,
    color_name: p.color_name,
    tile_color: p.tile_color,
    sizes: p.sizes_ml.join(", "),
    price: String(p.price_egp),
    old_price: p.old_price_egp === null ? "" : String(p.old_price_egp),
    description: p.description,
    sort_order: String(p.sort_order),
    is_visible: p.is_visible,
    is_available: p.is_available,
    image_path: p.image_path,
  };
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "bottle"
  );
}

export function ProductsTab() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);

  const products = useQuery({
    queryKey: ["products", "admin"],
    queryFn: async (): Promise<Product[]> => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("id", { ascending: true });
      if (error) throw new Error(error.message);
      return data;
    },
  });

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["products"] });
    await router.invalidate();
  };

  const save = useMutation({
    mutationFn: async (d: Draft) => {
      const sizes = [...new Set(d.sizes.split(/[,\s]+/).filter(Boolean).map(Number))];
      const price = Number(d.price);
      const oldPrice = d.old_price.trim() === "" ? null : Number(d.old_price);
      if (d.name.trim() === "" || d.color_name.trim() === "") throw new Error("Please enter the name and the color.");
      if (sizes.length === 0 || sizes.some((s) => !Number.isInteger(s) || s <= 0)) {
        throw new Error("Sizes must be whole numbers in ml, for example: 900, 710");
      }
      if (!Number.isInteger(price) || price < 0) throw new Error("The price must be a whole number of EGP.");
      if (oldPrice !== null && (!Number.isInteger(oldPrice) || oldPrice < 0)) {
        throw new Error("The old price must be a whole number of EGP, or empty.");
      }
      if (!/^#[0-9a-f]{6}$/i.test(d.tile_color)) throw new Error("Please pick a tile color.");

      let imagePath = d.image_path;
      if (photo) {
        imagePath = `${crypto.randomUUID()}.${fileExtension(photo)}`;
        const { error } = await supabase.storage.from("product-images").upload(imagePath, photo, { contentType: photo.type });
        if (error) throw new Error("The photo did not upload. Please try again.");
      }
      const values = {
        name: d.name.trim(),
        color_name: d.color_name.trim(),
        tile_color: d.tile_color,
        sizes_ml: sizes,
        price_egp: price,
        old_price_egp: oldPrice,
        description: d.description.trim(),
        sort_order: Number.isInteger(Number(d.sort_order)) ? Number(d.sort_order) : 0,
        is_visible: d.is_visible,
        is_available: d.is_available,
        image_path: imagePath,
      };
      if (d.id) {
        const { data, error } = await supabase.from("products").update(values).eq("id", d.id).select("id");
        if (error || data.length === 0) throw new Error("The bottle was not saved. Please try again.");
        return;
      }
      const base = slugify(values.name);
      let { error } = await supabase.from("products").insert({ ...values, slug: base });
      if (error?.code === "23505") {
        ({ error } = await supabase.from("products").insert({ ...values, slug: `${base}-${crypto.randomUUID().slice(0, 6)}` }));
      }
      if (error) throw new Error("The bottle was not added. Please try again.");
    },
    onSuccess: async () => {
      setDraft(null);
      setPhoto(null);
      await refresh();
      toast.success("Bottle saved");
    },
    onError: (error) => toast.error(error.message),
  });

  const toggle = useMutation({
    mutationFn: async (input: { id: string; is_visible: boolean }) => {
      const { data, error } = await supabase.from("products").update({ is_visible: input.is_visible }).eq("id", input.id).select("id");
      if (error || data.length === 0) throw new Error("That did not save. Please try again.");
    },
    onSuccess: refresh,
    onError: (error) => toast.error(error.message),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (draft) save.mutate(draft);
  };

  return (
    <div>
      <Button
        type="button"
        onClick={() => {
          setPhoto(null);
          setDraft(EMPTY);
        }}
      >
        <Plus /> Add a bottle
      </Button>

      {products.isPending ? (
        <Loader label="Loading bottles…" />
      ) : products.isError ? (
        <p role="alert" className="mt-6 text-sm text-destructive">
          The bottles could not be loaded. Please refresh the page.
        </p>
      ) : (
        <ul className="mt-6 space-y-3">
          {products.data.map((product) => (
            <li key={product.id} className="flex gap-4 rounded-3xl border bg-card p-3">
              <ProductTile product={product} compact className="h-24 w-20 shrink-0" />
              <div className="flex min-w-0 flex-1 flex-col py-1">
                <p className="truncate font-semibold">{product.name}</p>
                <p className="text-xs text-muted-foreground">{product.sizes_ml.map(sizeLabel).join(" · ")}</p>
                <Price price={product.price_egp} oldPrice={product.old_price_egp} className="text-sm" />
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                  <label className="flex items-center gap-2 text-sm">
                    <Switch
                      checked={product.is_visible}
                      disabled={toggle.isPending}
                      onCheckedChange={(checked) => toggle.mutate({ id: product.id, is_visible: checked })}
                    />
                    {product.is_visible ? "Shown in shop" : "Hidden"}
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setPhoto(null);
                      setDraft(toDraft(product));
                    }}
                  >
                    <Pencil /> Edit
                  </Button>
                </div>
                <GalleryEditor key={product.id + product.updated_at} product={product} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={draft !== null} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl">
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit bottle" : "Add a bottle"}</DialogTitle>
            <DialogDescription>Changes show in the shop as soon as you save.</DialogDescription>
          </DialogHeader>
          {draft && (
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="p-name">Name</Label>
                <Input id="p-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              </div>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                <div className="space-y-2">
                  <Label htmlFor="p-color">Color name</Label>
                  <Input id="p-color" value={draft.color_name} onChange={(e) => setDraft({ ...draft, color_name: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="p-tile">Tile color</Label>
                  <Input
                    id="p-tile"
                    type="color"
                    className="w-20 p-1.5"
                    value={draft.tile_color}
                    onChange={(e) => setDraft({ ...draft, tile_color: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="p-sizes">Sizes in ml, separated by commas</Label>
                <Input id="p-sizes" value={draft.sizes} onChange={(e) => setDraft({ ...draft, sizes: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="p-price">Price (EGP)</Label>
                  <Input id="p-price" inputMode="numeric" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="p-old">Old price (EGP)</Label>
                  <Input id="p-old" inputMode="numeric" value={draft.old_price} onChange={(e) => setDraft({ ...draft, old_price: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="p-desc">Description (optional)</Label>
                <Textarea id="p-desc" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="p-photo">Photo (JPG, PNG or WebP, up to 5 MB)</Label>
                <Input
                  id="p-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="h-auto py-3"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    const problem = file ? imageFileError(file) : null;
                    if (problem) {
                      e.target.value = "";
                      toast.error(problem);
                      setPhoto(null);
                      return;
                    }
                    setPhoto(file);
                  }}
                />
                {draft.image_path && !photo && (
                  <Button type="button" variant="outline" size="sm" onClick={() => setDraft({ ...draft, image_path: null })}>
                    Remove current photo
                  </Button>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="p-sort">Position in the shop (lower shows first)</Label>
                <Input id="p-sort" inputMode="numeric" value={draft.sort_order} onChange={(e) => setDraft({ ...draft, sort_order: e.target.value })} />
              </div>
              <label className="flex items-center gap-3 text-sm">
                <Switch checked={draft.is_visible} onCheckedChange={(checked) => setDraft({ ...draft, is_visible: checked })} />
                Show in the shop
              </label>
              <label className="flex items-center gap-3 text-sm">
                <Switch checked={draft.is_available} onCheckedChange={(checked) => setDraft({ ...draft, is_available: checked })} />
                Available to order
              </label>
              <Button type="submit" size="lg" className="w-full" disabled={save.isPending}>
                {save.isPending ? "Saving…" : "Save bottle"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
