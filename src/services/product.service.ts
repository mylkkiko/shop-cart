import { prisma } from "../lib/prisma";
import type { ProductResponse } from "../types/types";
import type { CreateProductInput } from "../validations/product.validator";

export async function createProduct(data: CreateProductInput): Promise<ProductResponse> {
    const product = await prisma.product.create({ data });
    return product;
}
