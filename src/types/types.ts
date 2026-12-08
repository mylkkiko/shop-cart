import type { PromoRejectionReason } from "../pricing";

export interface ProductResponse {
    id: number;
    name: string;
    price: number; 
    stock: number;
}

export interface CartItemResponse {
    product_id: number;
    name: string;
    price: number;       
    quantity: number;
    line_total: number;  
}

export interface CartResponse {
    id: number;
    items: CartItemResponse[];
    subtotal: number;
    discount: number;
    total: number;
    promo_code: string | null;
}

export interface CheckoutResponse {
    cart_id: number;
    items: CartItemResponse[];
    subtotal: number;
    discount: number;
    total: number;
    promo_code: string | null;
}

export type ErrorCode =
    | "validation_error"
    | "invalid_json"
    | "invalid_quantity"
    | "cart_empty"
    | "product_not_found"
    | "cart_not_found"
    | "promo_not_found"
    | "insufficient_stock"
    | "conflict"
    | "not_found"
    | "internal_error"
    | PromoRejectionReason; 

export interface ErrorResponse {
    success: false;
    error: ErrorCode;
    message: string;
    details?: { field: string; message: string; code: string }[];
}