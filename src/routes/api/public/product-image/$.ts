import { createFileRoute } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";

// Product photos are public shop content. The bucket's read rule only returns
// photos of visible products, so a hidden product's photo is a 404 here. The
// cache is kept to a day so a photo stops being served soon after hiding.
export const Route = createFileRoute("/api/public/product-image/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!/^[A-Za-z0-9_\-./]{1,200}$/.test(path) || path.includes("..")) {
          return new Response("Not found", { status: 404 });
        }
        const { data, error } = await supabase.storage.from("product-images").download(path);
        if (error || !data) return new Response("Not found", { status: 404 });
        return new Response(data, {
          headers: {
            "Content-Type": data.type || "application/octet-stream",
            "Cache-Control": "public, max-age=86400",
          },
        });
      },
    },
  },
});
