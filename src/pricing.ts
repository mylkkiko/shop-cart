import type { PromoType } from "./generated/prisma/client";

export interface PromoInput {
  type: PromoType;
  value: number;
  minCartTotal: number;
  expiresAt: Date;
  usageLimit: number;
  timesUsed: number;
}

export interface CartItemInput {
  price: number;
  quantity: number;
}

export interface Totals {
  subtotal: number;
  discount: number;
  total: number;
}

export type PromoRejectionReason =
  | "expired"
  | "usage_limit_reached"
  | "min_total_not_met";

export function validatePromo(
  promo: PromoInput,
  subtotal: number,
  now: Date,
): PromoRejectionReason | null {
  if (now.getTime() >= promo.expiresAt.getTime()) return "expired";
  if (promo.timesUsed >= promo.usageLimit) return "usage_limit_reached";
  if (subtotal < promo.minCartTotal) return "min_total_not_met";
  return null;
}

export function calculateTotals(
  items: readonly CartItemInput[],
  promo: PromoInput | null,
  now: Date,
): Totals {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  let discount = 0;
  if (promo && validatePromo(promo, subtotal, now) === null) {
    discount =
      promo.type === "percentage"
        ? Math.floor((subtotal * promo.value) / 100)
        : promo.value;
  }

  discount = Math.min(Math.max(discount, 0), subtotal);
  const total = Math.max(subtotal - discount, 0);

  return { subtotal, discount, total };
}
