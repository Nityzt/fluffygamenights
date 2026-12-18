# Backend

Spring Boot 3 (Java 21) and MySQL 8.4. Implements `contracts/openapi.yaml` plus the admin endpoints below.

## Before the first build

The product seed is shared with the frontend. From the repository root:

    cp contracts/fixtures/products.json backend/src/main/resources/seed/products.json

Then run `docker compose up --build`. Flyway creates the tables, and an empty database gets the products, the
administrator from `.env`, and the demo customer `demo@fgn.local` / `password123`.
To start again with an empty database: `docker compose down -v`.

## Layers

| Package | Job |
|---|---|
| `web` | Controllers: HTTP in, JSON out. `ErrorHandler` gives every failure one format. |
| `service` | Business rules: cart, checkout, tax, accounts. `PaymentClient` calls the payment service. |
| `dao` | All SQL (DAO pattern). |
| `model` | Plain data records. |
| `config` | Sign-in handling, password hashing, first-run data. |

## Checkout

One transaction: lock the products, check stock and price, charge the card, save the order, reduce the stock and
empty the cart. Any failure undoes all of it. Repeating an `Idempotency-Key` returns the first order.

Payments are mock: a card ending in 0002 is declined, and so is every 3rd payment, as the spec suggests.

## Admin endpoints

All need the token of an ADMIN account. Lists take `page` and `size`.

| Method and path | Purpose |
|---|---|
| `GET /api/admin/orders?customerId=&productId=&from=&to=` | Sales history; dates are `YYYY-MM-DD` |
| `GET /api/admin/orders/{id}` | One order |
| `GET /api/admin/customers?q=` | Search customers |
| `GET /api/admin/customers/{id}` | One customer |
| `PUT /api/admin/customers/{id}` | Edit a customer; same body as `PUT /api/me` |
| `GET /api/admin/products?q=` | All products, including inactive ones |
| `POST /api/admin/products` | Add a product: `sku, name, description, category, brand, priceCents, stock` |
| `PATCH /api/admin/products/{id}/stock` | Change stock: `{"delta": 5}` or `{"delta": -2}` |
| `GET /api/admin/inventory/history?productId=` | Stock changes, newest first |

## Tests

Unit tests: `mvn test` in `backend/` and `payment-service/`. API tests, with the stack running:

    npx newman run postman/fluffygamenights.postman_collection.json --env-var adminPassword=<ADMIN_PASSWORD from .env>
