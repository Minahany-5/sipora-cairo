import { describe, expect, it } from "vitest";

import { computeTotals } from "@/lib/pricing";

const base = { loyaltyDiscountPercent: 25, deliveryFee: 80 };

describe("order totals", () => {
  it("adds the 80 EGP delivery fee to an 850 EGP bottle", () => {
    const totals = computeTotals({ ...base, lines: [{ unitPrice: 850, quantity: 1 }], priorOrders: 0 });
    expect(totals).toMatchObject({ subtotal: 850, discount: 0, deliveryFee: 80, total: 930 });
  });

  it("takes 25% off the products, not the delivery fee, on the 3rd order", () => {
    const totals = computeTotals({ ...base, lines: [{ unitPrice: 850, quantity: 2 }], priorOrders: 2 });
    expect(totals.discount).toBe(425);
    expect(totals.deliveryFee).toBe(80);
    expect(totals.total).toBe(1700 - 425 + 80);
  });

  it("gives no discount on the 1st, 2nd or 4th order", () => {
    for (const priorOrders of [0, 1, 3]) {
      const totals = computeTotals({ ...base, lines: [{ unitPrice: 850, quantity: 1 }], priorOrders });
      expect(totals.discount).toBe(0);
    }
  });
});
