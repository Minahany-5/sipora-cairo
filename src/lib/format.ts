const numberFormat = new Intl.NumberFormat("en-EG");

export function formatEGP(amount: number): string {
  return `${numberFormat.format(amount)} EGP`;
}

export function sizeLabel(ml: number): string {
  return `${ml} ml`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// "+20 1210033628" -> "201210033628", "01210033628" -> "201210033628"
export function whatsappLink(number: string, text?: string): string {
  let digits = number.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = `20${digits.slice(1)}`;
  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${digits}${query}`;
}

// True when dark text reads better on this hex color.
export function isLightColor(hex: string): boolean {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match?.[1]) return true;
  const value = parseInt(match[1], 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
}

export const ORDER_STATUSES = ["new", "confirmed", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: "New",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export type PaymentStatus = "cash_on_delivery" | "awaiting_approval" | "approved" | "rejected";

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  cash_on_delivery: "Cash on delivery",
  awaiting_approval: "Instapay · waiting for approval",
  approved: "Instapay · approved",
  rejected: "Instapay · rejected",
};
