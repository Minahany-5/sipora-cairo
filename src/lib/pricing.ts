// Mirrors the place_order database routine, which is what actually sets the
// amounts on an order. This copy only previews them in the bag and checkout.

export type PricedLine = { unitPrice: number; quantity: number };

export type Totals = {
  subtotal: number;
  discountPercent: number;
  discount: number;
  deliveryFee: number;
  total: number;
};

// The loyalty discount applies to the customer's 3rd order: exactly two
// earlier orders that were not cancelled.
export const LOYALTY_ORDER_NUMBER = 3;

export function isLoyaltyOrder(priorOrders: number): boolean {
  return priorOrders === LOYALTY_ORDER_NUMBER - 1;
}

export function computeTotals(input: {
  lines: PricedLine[];
  priorOrders: number;
  loyaltyDiscountPercent: number;
  deliveryFee: number;
}): Totals {
  const subtotal = input.lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const discountPercent = isLoyaltyOrder(input.priorOrders) ? input.loyaltyDiscountPercent : 0;
  // products only: the delivery fee is never discounted
  const discount = Math.round((subtotal * discountPercent) / 100);
  return {
    subtotal,
    discountPercent,
    discount,
    deliveryFee: input.deliveryFee,
    total: subtotal - discount + input.deliveryFee,
  };
}
