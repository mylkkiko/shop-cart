import { AppError } from "../errors/AppError";
import { Prisma } from "../generated/prisma/client";
import { prisma } from "../lib/prisma";
import { calculateTotals, validatePromo } from "../pricing";
import { promoReasonMessages } from "../errors/promoMessages";
import type { CartResponse } from "../types/types";

const cartInclude = {
    items: { include: { product: true }, orderBy: { id: "asc" } },
    promo: true,
} satisfies Prisma.CartInclude;

type CartWithRelations = Prisma.CartGetPayload<{ include: typeof cartInclude }>;

function toCartResponse(cart: CartWithRelations): CartResponse {
    const items = cart.items.map((item) => ({
        product_id: item.productId,
        name: item.product.name,
        price: item.product.price,
        quantity: item.quantity,
        line_total: item.product.price * item.quantity,
    }));

    const totals = calculateTotals(items, cart.promo, new Date());

    return {
        id: cart.id,
        items,
        subtotal: totals.subtotal,
        discount: totals.discount,
        total: totals.total,
        promo_code: cart.promoCode,
    };
}

export async function createCart(): Promise<CartResponse> {
    const cart = await prisma.cart.create({ data: {}, include: cartInclude });
    return toCartResponse(cart);
}

export async function getCart(cartId: number): Promise<CartResponse> {
    const cart = await prisma.cart.findUnique({
        where: { id: cartId },
        include: cartInclude,
    });

    if (!cart) {
        throw new AppError(404, "cart_not_found", "Cart not found");
    }

    return toCartResponse(cart);
}

export async function setItemQuantity(cartId: number, productId: number, quantity: number): Promise<CartResponse> {
    const cart = await prisma.cart.findUnique({ where: { id: cartId } });
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!cart) {
        throw new AppError(404, "cart_not_found", "Cart not found");
    }
    if (!product) {
        throw new AppError(404, "product_not_found", "Product not found");
    }
    if (quantity > product.stock) {
        throw new AppError(400, "invalid_quantity", "Invalid quantity");
    }
    if (quantity === 0) {
        await prisma.cartItem.deleteMany({ where: { cartId, productId } });
        return getCart(cartId);
    }
    await prisma.cartItem.upsert({
        where: { cartId_productId: { cartId, productId } },
        create: { cartId, productId, quantity },
        update: { quantity }
    });
    return getCart(cartId);
}

export async function applyPromo(cartId: number, code: string): Promise<CartResponse> {
    const cart = await prisma.cart.findUnique({
        where: { id: cartId },
        include: { items: { include: { product: true } } },
    });
    if (!cart) {
        throw new AppError(404, "cart_not_found", "Cart not found");
    }

    const promo = await prisma.promoCode.findUnique({ where: { code } });
    if (!promo) {
        throw new AppError(404, "promo_not_found", "Promo code not found");
    }

    const now = new Date();
    const items = cart.items.map((item) => ({
        price: item.product.price,
        quantity: item.quantity,
    }));
    const { subtotal } = calculateTotals(items, null, now);
    const reason = validatePromo(promo, subtotal, now);
    if (reason) {
        throw new AppError(400, reason, promoReasonMessages[reason]);
    }

    await prisma.cart.update({
        where: { id: cartId },
        data: { promoCode: code },
    });

    return getCart(cartId);
}

export async function removePromo(cartId: number): Promise<CartResponse> {
    const cart = await prisma.cart.findUnique({where: { id: cartId }});
    if (!cart) {
        throw new AppError(404, "cart_not_found", "Cart not found");
    }
    await prisma.cart.update({
        where: { id: cartId },
        data: { promoCode: null }
    });
    return getCart(cartId);
}