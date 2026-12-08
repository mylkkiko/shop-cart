# Shopping Cart with Promo Codes

REST API for a shopping cart with promo codes and checkout.

## Stack

- Node.js, TypeScript
- Express 5
- PostgreSQL
- Prisma 7 (with `@prisma/adapter-pg`)
- Zod (request validation)
- Vitest (unit tests)

## Setup

```bash
npm install
```

Create a `.env` file in the project root:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/shop_cart"
PORT=3002
```

Then:

```bash
npx prisma migrate dev     # apply migrations
npx prisma generate        # generate Prisma Client into src/generated/prisma
npm run seed               # seed promo codes
npm run dev                # start the server (tsx watch)
npm test                   # run unit tests once (npm run test:watch for watch mode)
```

## Endpoints

All amounts are integers in cents.

| Method | Path                  | Description                                                        | Request body                              |
|--------|-----------------------|--------------------------------------------------------------------|-------------------------------------------|
| POST   | `/products`           | Create a product                                                   | `{ "name": "A", "price": 5000, "stock": 3 }` |
| POST   | `/carts`              | Create an empty cart                                               | —                                         |
| GET    | `/carts/:id`          | Get cart with items, subtotal, discount, total                     | —                                         |
| PUT    | `/carts/:id/items`    | Set quantity of a product in the cart (`0` removes the item)       | `{ "product_id": 1, "quantity": 2 }`      |
| POST   | `/carts/:id/promo`    | Apply a promo code to the cart                                     | `{ "code": "SAVE10" }`                    |
| DELETE | `/carts/:id/promo`    | Remove the promo code from the cart                                | —                                         |
| POST   | `/carts/:id/checkout` | Check out: decrement stock, count promo usage, empty the cart      | —                                         |

Cart response:

```json
{
  "id": 1,
  "items": [
    { "product_id": 1, "name": "A", "price": 5000, "quantity": 2, "line_total": 10000 }
  ],
  "subtotal": 10000,
  "discount": 1000,
  "total": 9000,
  "promo_code": "SAVE10"
}
```

Checkout returns the same shape with `cart_id` instead of `id`.

## Seeded promo codes

| Code       | Type       | Value  | Min cart total | Expires at | Usage limit |
|------------|------------|--------|----------------|------------|-------------|
| `SAVE10`   | percentage | 10 %   | 8000           | 2027-12-31 | 100         |
| `MINUS500` | fixed      | 500    | 0              | 2027-12-31 | 100         |
| `EXPIRED`  | percentage | 20 %   | 0              | 2020-01-01 | 100         |
| `LIMITED`  | fixed      | 1000   | 0              | 2027-12-31 | 1           |

## Errors

All errors have the same format:

```json
{ "success": false, "error": "invalid_quantity", "message": "Quantity must be a non-negative integer" }
```

`validation_error` additionally includes a `details` array (`field`, `message`, `code`).

| Code                  | Status | When                                                            |
|-----------------------|--------|-----------------------------------------------------------------|
| `validation_error`    | 400    | Request body or params fail validation                          |
| `invalid_json`        | 400    | Request body is not valid JSON                                  |
| `invalid_quantity`    | 400    | Quantity is not a non-negative integer, or exceeds stock        |
| `cart_empty`          | 400    | Checkout of an empty cart                                       |
| `expired`             | 400    | Promo code has expired                                          |
| `usage_limit_reached` | 400    | Promo code usage limit reached                                  |
| `min_total_not_met`   | 400    | Cart subtotal is below the code's minimum                       |
| `cart_not_found`      | 404    | Cart does not exist                                             |
| `product_not_found`   | 404    | Product does not exist                                          |
| `promo_not_found`     | 404    | Promo code does not exist                                       |
| `not_found`           | 404    | Unknown route or record                                         |
| `insufficient_stock`  | 409    | Not enough stock at checkout                                    |
| `conflict`            | 409    | Unique constraint violation                                     |
| `internal_error`      | 500    | Unexpected server error                                         |

## Architecture

```
routes → controllers → services → pricing
```

- **routes** (`src/routes`) — map HTTP methods and paths to controllers.
- **controllers** (`src/controllers`) — validate input with Zod, call services, send responses.
- **services** (`src/services`) — business logic and database access via Prisma.
- **pricing** (`src/pricing.ts`) — pure functions (`calculateTotals`, `validatePromo`) with no I/O, covered by unit tests (`src/pricing.test.ts`).
- Errors are thrown as `AppError` and turned into JSON by `src/middlewares/errorHandler.ts`.

## Example flow

Product A costs 5000 with stock 3. Assuming it gets id `1` and the cart gets id `1`:

```bash
# 1. Create product A (price 5000, stock 3)
curl -X POST http://localhost:3002/products \
  -H "Content-Type: application/json" \
  -d '{"name": "A", "price": 5000, "stock": 3}'

# 2. Create a cart
curl -X POST http://localhost:3002/carts

# 3. Put 2 x A in the cart → subtotal 10000, discount 0, total 10000
curl -X PUT http://localhost:3002/carts/1/items \
  -H "Content-Type: application/json" \
  -d '{"product_id": 1, "quantity": 2}'

# 4. Apply SAVE10 → subtotal 10000, discount 1000, total 9000
curl -X POST http://localhost:3002/carts/1/promo \
  -H "Content-Type: application/json" \
  -d '{"code": "SAVE10"}'

# 5. Reduce to 1 x A → subtotal 5000 is below 8000: discount 0, total 5000,
#    promo_code is still "SAVE10"
curl -X PUT http://localhost:3002/carts/1/items \
  -H "Content-Type: application/json" \
  -d '{"product_id": 1, "quantity": 1}'

# 6. Back to 2 x A → SAVE10 applies again: discount 1000, total 9000
curl -X PUT http://localhost:3002/carts/1/items \
  -H "Content-Type: application/json" \
  -d '{"product_id": 1, "quantity": 2}'

# 7. Check out → total 9000; stock of A becomes 1, SAVE10 timesUsed becomes 1, cart is emptied
curl -X POST http://localhost:3002/carts/1/checkout
```
