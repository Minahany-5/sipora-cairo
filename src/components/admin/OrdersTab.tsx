import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Loader } from "@/components/site/Loader";
import { OrderLines, StatusBadge } from "@/components/site/OrderBits";
import { ScreenshotButton } from "@/components/site/ScreenshotButton";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import {
  formatDateTime,
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
  PAYMENT_STATUS_LABELS,
  whatsappLink,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/format";
import type { OrderWithItems } from "@/lib/queries";

const PAGE = 20;
type Filter = "all" | "awaiting" | OrderStatus;

export function OrdersTab() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>("all");
  const [limit, setLimit] = useState(PAGE);

  const orders = useQuery({
    queryKey: ["orders", "admin", filter, limit],
    queryFn: async (): Promise<OrderWithItems[]> => {
      let query = supabase.from("orders").select("*, order_items(*)");
      if (filter === "awaiting") query = query.eq("payment_status", "awaiting_approval");
      else if (filter !== "all") query = query.eq("status", filter);
      const { data, error } = await query
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(limit + 1);
      if (error) throw new Error(error.message);
      return data;
    },
    placeholderData: (previous) => previous,
  });

  const update = useMutation({
    mutationFn: async (input: { id: string; patch: { status?: OrderStatus; payment_status?: PaymentStatus } }) => {
      const { data, error } = await supabase.from("orders").update(input.patch).eq("id", input.id).select("id");
      if (error || data.length === 0) throw new Error("The order was not updated. Please try again.");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      toast.success("Order updated");
    },
    onError: (error) => toast.error(error.message),
  });

  const rows = orders.data?.slice(0, limit) ?? [];
  const hasMore = (orders.data?.length ?? 0) > limit;

  return (
    <div>
      <Select value={filter} onValueChange={(value) => setFilter(value as Filter)}>
        <SelectTrigger aria-label="Show orders" className="h-11 w-full max-w-xs rounded-full bg-card px-4">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All orders</SelectItem>
          <SelectItem value="awaiting">Instapay waiting for approval</SelectItem>
          {ORDER_STATUSES.map((status) => (
            <SelectItem key={status} value={status}>
              {ORDER_STATUS_LABELS[status]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {orders.isPending ? (
        <Loader label="Loading orders…" />
      ) : orders.isError ? (
        <p role="alert" className="mt-6 text-sm text-destructive">
          The orders could not be loaded. Please refresh the page.
        </p>
      ) : rows.length === 0 ? (
        <p className="mt-6 rounded-3xl border bg-card p-8 text-center text-muted-foreground">No orders here yet.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {rows.map((order) => (
            <li key={order.id} className="rounded-3xl border bg-card p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-display text-xl font-semibold">Order #{order.order_number}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(order.created_at)}</p>
                </div>
                <StatusBadge status={order.status} />
              </div>
              <div className="mt-4 grid gap-5 md:grid-cols-2">
                <div className="space-y-1 text-sm">
                  <p className="font-semibold">{order.customer_name}</p>
                  <p>
                    <a href={`tel:${order.phone}`} className="underline">
                      {order.phone}
                    </a>{" "}
                    ·{" "}
                    <a href={whatsappLink(order.phone)} target="_blank" rel="noreferrer" className="underline">
                      WhatsApp
                    </a>
                  </p>
                  <p className="whitespace-pre-line text-muted-foreground">{order.address}</p>
                  {order.notes && <p className="text-muted-foreground">Note: {order.notes}</p>}
                  <Button asChild variant="outline" size="sm" className="mt-2">
                    <a
                      href={`https://www.google.com/maps?q=${order.latitude},${order.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MapPin /> Open pin in Google Maps
                    </a>
                  </Button>
                </div>
                <OrderLines order={order} />
              </div>
              <div className="mt-4 grid gap-4 rounded-2xl bg-muted p-4 md:grid-cols-2">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Order status</p>
                  <Select
                    value={order.status}
                    onValueChange={(value) => update.mutate({ id: order.id, patch: { status: value as OrderStatus } })}
                  >
                    <SelectTrigger aria-label={`Status of order ${order.order_number}`} className="h-11 rounded-full bg-card px-4">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ORDER_STATUSES.map((status) => (
                        <SelectItem key={status} value={status}>
                          {ORDER_STATUS_LABELS[status]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Payment</p>
                  <p className="text-sm font-medium">{PAYMENT_STATUS_LABELS[order.payment_status]}</p>
                  {order.payment_method === "instapay" && (
                    <div className="mt-2 space-y-2">
                      {order.instapay_reference && <p className="break-all text-sm">Reference: {order.instapay_reference}</p>}
                      <div className="flex flex-wrap gap-2">
                        {order.instapay_screenshot_path && <ScreenshotButton path={order.instapay_screenshot_path} />}
                        {order.payment_status !== "approved" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="aqua"
                            disabled={update.isPending}
                            onClick={() => update.mutate({ id: order.id, patch: { payment_status: "approved" } })}
                          >
                            Approve payment
                          </Button>
                        )}
                        {order.payment_status !== "rejected" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            disabled={update.isPending}
                            onClick={() => update.mutate({ id: order.id, patch: { payment_status: "rejected" } })}
                          >
                            Reject payment
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {hasMore && (
        <Button type="button" variant="outline" className="mt-5 w-full" onClick={() => setLimit((l) => l + PAGE)}>
          Show older orders
        </Button>
      )}
    </div>
  );
}
