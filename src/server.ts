import "dotenv/config";
import express from "express";
import cartRouter from "./routes/cart.route";
import productRouter from "./routes/product.route";
import { errorHandler } from "./middlewares/errorHandler";

const app = express();

const port = Number(process.env.PORT) || 3002;

app.use(express.json());
app.use("/carts", cartRouter);
app.use("/products", productRouter);

app.use((_req, res) => {
  res.status(404).json({ success: false, error: "not_found", message: "Route not found" });
});

app.use(errorHandler);

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});