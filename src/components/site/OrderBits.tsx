import { formatEGP, ORDER_STATUS_LABELS, sizeLabel, type OrderStatus } from "@/lib/format";
import type { OrderWithItems } from "@/lib/queries";
import { cn } from "@/lib/utils";

const STATUS_TONES: Record<OrderStatus, string> = {
  new: "bg-lavender text-plum",
  confirmed: "bg-lime text-plum",
  shipped: "bg-mint text-plum",
  delivered: "bg-aqua text-plum",
  cancelled: "bg-muted text-muted-foreground line-through",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={cn("inline-flex h-7 items-center rounded-full px-3 text-xs font-semibold", STATUS_TONES[status])}>
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

export function OrderLines({ order }: { order: OrderWithItems }) {
  return (
    <div>
      <ul className="divide-y text-sm">
        {order.order_items.map((item) => (
          <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2">
            <span className="min-w-0">
              <span className="block truncate font-medium">{item.product_name}</span>
              <span className="text-muted-foreground">
                {sizeLabel(item.size_ml)} · {item.quantity} × {formatEGP(item.unit_price_egp)}
              </span>
            </span>
            <span className="font-medium">{formatEGP(item.unit_price_egp * item.quantity)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-2 space-y-1 border-t pt-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Bottles</dt>
          <dd>{formatEGP(order.subtotal_egp)}</dd>
        </div>
        {order.discount_egp > 0 && (
          <div className="flex justify-between text-aqua">
            <dt>3rd order, {order.discount_percent}% off</dt>
            <dd>−{formatEGP(order.discount_egp)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Delivery</dt>
          <dd>{formatEGP(order.delivery_fee_egp)}</dd>
        </div>
        <div className="flex justify-between text-base font-semibold">
          <dt>Total</dt>
          <dd>{formatEGP(order.total_egp)}</dd>
        </div>
      </dl>
    </div>
  );
}
