import { AppError } from "../errors/AppError";
import { promoReasonMessages } from "../errors/promoMessages";
import { prisma } from "../lib/prisma";
import { calculateTotals, validatePromo } from "../pricing";
import type { CartItemResponse, CheckoutResponse } from "../types/types";

export async function checkout(cartId: number): Promise<CheckoutResponse> {
    return prisma.$transaction(async (tx) => {
        const cart = await tx.cart.findUnique({
            where: { id: cartId },
            include: {
                items: { include: { product: true }, orderBy: { id: "asc" } },
                promo: true,
            },
        });
        if (!cart) {
            throw new AppError(404, "cart_not_found", "Cart not found");
        }
        if (cart.items.length === 0) {
            throw new AppError(400, "cart_empty", "Cart is empty");
        }

        const now = new Date();
        const pricingItems = cart.items.map((item) => ({
            price: item.product.price,
            quantity: item.quantity,
        }));
        const totals = calculateTotals(pricingItems, cart.promo, now);

        const { promo } = cart;
        if (promo) {
            const reason = validatePromo(promo, totals.subtotal, now);
            if (reason) {
                throw new AppError(400, reason, promoReasonMessages[reason]);
            }

            const { count } = await tx.promoCode.updateMany({
                where: { code: promo.code, timesUsed: { lt: promo.usageLimit } },
                data: { timesUsed: { increment: 1 } },
            });
            if (count === 0) {
                throw new AppError(400, "usage_limit_reached", promoReasonMessages.usage_limit_reached);
            }
        }

        for (const item of cart.items) {
            const { count } = await tx.product.updateMany({
                where: { id: item.productId, stock: { gte: item.quantity } },
                data: { stock: { decrement: item.quantity } },
            });
            if (count === 0) {
                throw new AppError(409, "insufficient_stock", `Insufficient stock for product ${item.productId}`);
            }
        }

        const items: CartItemResponse[] = cart.items.map((item) => ({
            product_id: item.productId,
            name: item.product.name,
            price: item.product.price,
            quantity: item.quantity,
            line_total: item.product.price * item.quantity,
        }));

        await tx.cartItem.deleteMany({ where: { cartId } });
        await tx.cart.update({
            where: { id: cartId },
            data: { promoCode: null },
        });

        return {
            cart_id: cart.id,
            items,
            subtotal: totals.subtotal,
            discount: totals.discount,
            total: totals.total,
            promo_code: promo ? promo.code : null,
        };
    });
}
