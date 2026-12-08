import { Router } from "express";
import * as productController from "../controllers/product.controller";
const productRouter = Router();

productRouter.post("/", productController.create);

export default productRouter;