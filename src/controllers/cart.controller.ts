import * as cartService from "../services/cart.service";
import * as checkoutService from "../services/checkout.service";
import type { Request, Response } from "express";
import { AppError } from "../errors/AppError";
import { cartIdParamSchema, setItemSchema, applyPromoSchema } from "../validations/product.validator";

export const createCart = async(_req: Request, res: Response) => {
    const cart = await cartService.createCart();
    res.status(201).json(cart);
}

export const getCart = async(req: Request, res: Response) => {
    const {id} = cartIdParamSchema.parse(req.params);
    const cart = await cartService.getCart(id);
    res.status(200).json(cart);
}

export const setItem = async(req: Request, res: Response) => {
    const { id } = cartIdParamSchema.parse(req.params);
    const result = setItemSchema.safeParse(req.body);
    if (!result.success) {
        if (result.error.issues.some((issue) => issue.path[0] === "quantity")) {
            throw new AppError(400, "invalid_quantity", "Quantity must be a non-negative integer");
        }
        throw result.error;
    }
    const { product_id, quantity } = result.data;
    const cart = await cartService.setItemQuantity(id, product_id, quantity)
    res.status(200).json(cart);
}

export const applyPromo = async(req: Request, res: Response) => {
    const { id } = cartIdParamSchema.parse(req.params);
    const { code } = applyPromoSchema.parse(req.body);
    const cart = await cartService.applyPromo(id, code)
    res.status(200).json(cart);
}

export const removePromo = async(req: Request, res: Response) => {
    const { id } = cartIdParamSchema.parse(req.params);
    const cart = await cartService.removePromo(id);
    res.status(200).json(cart);
}

export const checkout = async(req: Request, res: Response) => {
    const { id } = cartIdParamSchema.parse(req.params);
    const cart = await checkoutService.checkout(id);
    res.status(200).json(cart);
}