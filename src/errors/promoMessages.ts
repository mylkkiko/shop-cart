import type { PromoRejectionReason } from "../pricing";

export const promoReasonMessages: Record<PromoRejectionReason, string> = {
    expired: "Promo code has expired",
    usage_limit_reached: "Promo code usage limit reached",
    min_total_not_met: "Cart total is below the minimum for this code",
};
