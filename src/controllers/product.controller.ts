import * as productService from "../services/product.service";
import { Request, Response } from "express";
import { createProductSchema } from "../validations/product.validator";

export const create = async(req: Request, res: Response) => {
    const data =  createProductSchema.parse(req.body);
    const product = await productService.createProduct(data);
    res.status(201).json(product);
}

