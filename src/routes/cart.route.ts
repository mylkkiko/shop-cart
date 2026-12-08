import { Router } from "express";
import * as cartController from "../controllers/cart.controller";
const cartRouter = Router();

cartRouter.post("/", cartController.createCart);
cartRouter.get("/:id", cartController.getCart);
cartRouter.put("/:id/items", cartController.setItem);
cartRouter.post("/:id/promo", cartController.applyPromo);
cartRouter.delete("/:id/promo", cartController.removePromo);
cartRouter.post("/:id/checkout", cartController.checkout);

export default cartRouter;