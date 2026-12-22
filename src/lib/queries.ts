import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Product = Tables<"products">;
export type StoreSettings = Tables<"store_settings">;
export type Order = Tables<"orders">;
export type OrderItem = Tables<"order_items">;
export type OrderWithItems = Order & { order_items: OrderItem[] };
export type Profile = Tables<"profiles">;
export type ContactMessage = Tables<"contact_messages">;

// Shown only if the settings cannot be read, so the shop still opens.
export const FALLBACK_SETTINGS: StoreSettings = {
  id: true,
  delivery_fee_egp: 80,
  loyalty_discount_percent: 25,
  instapay_number: "01210033628",
  whatsapp_number: "+201210033628",
  instagram_url: "",
  updated_at: "1970-01-01T00:00:00.000Z",
};

export const STORE_EMAIL = "minahany455@gmail.com";

export const productsQuery = queryOptions({
  queryKey: ["products", "visible"],
  queryFn: async (): Promise<Product[]> => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("is_visible", true)
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true });
    if (error) throw new Error(error.message);
    return data;
  },
  staleTime: 30_000,
});

export const productQuery = (slug: string) =>
  queryOptions({
    queryKey: ["products", "slug", slug],
    queryFn: async (): Promise<Product | null> => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("slug", slug)
        .eq("is_visible", true)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
    staleTime: 30_000,
  });

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: async (): Promise<StoreSettings> => {
    const { data, error } = await supabase.from("store_settings").select("*").maybeSingle();
    if (error) throw new Error(error.message);
    return data ?? FALLBACK_SETTINGS;
  },
  staleTime: 30_000,
});

export function productImageUrl(path: string | null): string | null {
  if (!path) return null;
  return `/api/public/product-image/${path.split("/").map(encodeURIComponent).join("/")}`;
}

// Number of this customer's earlier orders that count towards the loyalty discount.
export const priorOrdersQuery = (userId: string) =>
  queryOptions({
    queryKey: ["orders", "prior-count", userId],
    queryFn: async (): Promise<number> => {
      const { count, error } = await supabase
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .neq("status", "cancelled");
      if (error) throw new Error(error.message);
      return count ?? 0;
    },
  });

export const isAdminQuery = (userId: string) =>
  queryOptions({
    queryKey: ["is-admin", userId],
    queryFn: async (): Promise<boolean> => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
      if (error) throw new Error(error.message);
      return data === true;
    },
    staleTime: 60_000,
  });
