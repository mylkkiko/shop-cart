import { z } from "zod";

export const cartIdParamSchema = z.object({
    id: z.coerce.number().int().positive(),
});

export const createProductSchema = z.object({
    name: z.string().trim().min(1, { error: "name is required" }),
    price: z.number().int({ error: "price must be an integer (cents)" }).positive(),
    stock: z.number().int().nonnegative(),
});

export const setItemSchema = z.object({
    product_id: z.number().int().positive(),
    quantity: z.number().int({ error: "quantity must be an integer" }).nonnegative(),
});

export const applyPromoSchema = z.object({
    code: z.string().trim().min(1, { error: "code is required" }),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type SetItemInput = z.infer<typeof setItemSchema>;
export type ApplyPromoInput = z.infer<typeof applyPromoSchema>;