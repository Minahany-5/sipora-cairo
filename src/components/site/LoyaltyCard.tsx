import { Gift } from "lucide-react";

import { isLoyaltyOrder } from "@/lib/pricing";
import { useSettings } from "@/lib/settings-context";

// priorOrders is null while signed out or still loading.
export function LoyaltyCard({ priorOrders }: { priorOrders: number | null }) {
  const { loyalty_discount_percent: percent } = useSettings();
  if (percent <= 0) return null;

  let detail = "Sign in when you check out so your orders count.";
  if (priorOrders !== null) {
    if (isLoyaltyOrder(priorOrders)) detail = `This is your 3rd order. ${percent}% off your bottles is applied at checkout.`;
    else if (priorOrders < 2) detail = `This will be order ${priorOrders + 1} of 3.`;
    else detail = "You have already had your 3rd-order discount. Thank you for coming back!";
  }
  const filled = priorOrders === null ? 0 : Math.min(priorOrders + 1, 3);

  return (
    <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-lime to-mint p-5 text-plum">
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cream/70">
          <Gift className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="font-display text-xl font-semibold leading-tight">
            Your 3rd order unlocks {percent}% off your bottles
          </p>
          <p className="mt-1 text-sm opacity-80">{detail}</p>
          <div className="mt-3 flex gap-1.5" aria-hidden="true">
            {[1, 2, 3].map((step) => (
              <span
                key={step}
                className={`h-2.5 w-9 rounded-full ${step <= filled ? "bg-plum" : "bg-plum/20"}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

