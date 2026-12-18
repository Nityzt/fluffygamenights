# fluffygamenights

An online board-game store for game nights, built for the EECS 4413 team project.

## Run

Needs Docker (Docker Desktop, or Docker Engine with the compose plugin).

```sh
cp .env.example .env
docker compose up --build
```

Then open http://localhost:8088. Order confirmation emails arrive in the Mailpit inbox at http://localhost:8025.

| Account | Sign in with |
|---|---|
| Demo customer (saved address and card) | `demo@fgn.local` / `password123` |
| Two more customers | `alex@fgn.local`, `sam@fgn.local` / `password123` |
| Administrator | `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env` |

The first start seeds the database: the catalogue, these accounts and 8 past orders over the last month, so the purchase history, sales, dashboard and exports have data. To start again from an empty database: `docker compose down -v`.

Frontend hot reload: with the stack running, `cd frontend && npm install && npm run dev`. Vite proxies `/api` to the stack on port 8088.

This app runs privately (Docker, self-hosted only). The product images are publisher box art, credited on each product page, and are used only for this course project, so the app is not deployed publicly.

## What's inside

| Folder | What it is |
|---|---|
| `frontend/` | React + Vite + TypeScript single-page app, served by nginx, which also proxies `/api` to the backend |
| `backend/` | Spring Boot 3 (Java 21) REST API with MySQL 8.4: MVC controllers, services, DAOs. See `backend/README.md` |
| `payment-service/` | Mock payment web service (separate REST service) |
| `contracts/openapi.yaml` | The API contract between frontend and backend |
| `postman/` | Postman collection of back-end test cases |
| `docs/spec/` | The project specification |

Services in `docker-compose.yml`: `web` (nginx and the app, the only port published, 127.0.0.1:8088), `backend`, `payment-service`, `mysql` and `mailpit`.

## Features

Customers (catalogue and cart work with or without signing in):
- Register with name, shipping and billing address and a card; sign in and out
- Catalogue with images; filter by category and publisher; keyword search; sort by price (both ways) and name
- Product page with details, stock remaining, a "How to play" rules preview, and a credited box image
- Cart: add, change quantity, remove, with totals updated straight away; the cart is kept across sign-out and merged into the account at sign-in
- Checkout: sign in or register without losing the cart; use the saved address and card or enter different ones; quantities above stock are rejected; stock goes down when an order is placed
- Mock payment: every 3rd payment, and any card ending in `0002`, is declined with "Credit Card Authorization Failed.", and the customer can edit the details and try again or quit
- Order summary, confirmation email, and purchase history on the account page; edit name, addresses and card

Administrators (`/admin`):
- Sales history filtered by customer, product and date, with order details; export as CSV or PDF
- Customer accounts: search, view, edit details, purchase history
- Inventory: add or remove stock, add new products, stock history
- Sales dashboard: revenue by day, top games and revenue by category

## Back-end tests

Postman (with the stack running):

```sh
npx newman run postman/fluffygamenights.postman_collection.json --env-var adminPassword=<ADMIN_PASSWORD from .env>
```

The same API with curl (`jq` extracts the token):

```sh
API=http://localhost:8088/api

# Catalogue: search, filter and sort; one product
curl "$API/products?q=dice&sort=price_asc&size=5"
curl "$API/products?category=classics&brand=Hasbro%20Gaming"
curl "$API/products/1"

# Sign in as the demo customer
TOKEN=$(curl -s -X POST "$API/auth/login" -H 'Content-Type: application/json' \
  -d '{"email":"demo@fgn.local","password":"password123"}' | jq -r .token)

# Cart: add two copies of product 1, then view it
curl -X POST "$API/cart/items" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"productId":1,"qty":2}'
curl "$API/cart" -H "Authorization: Bearer $TOKEN"

# Checkout with the saved address and card, confirming the total the customer saw
# (a changed price gives 409 PRICE_CHANGED; every 3rd payment is declined with 402)
TOTAL=$(curl -s "$API/cart" -H "Authorization: Bearer $TOKEN" | jq .totalCents)
curl -X POST "$API/checkout" -H "Authorization: Bearer $TOKEN" -H "Idempotency-Key: $(uuidgen)" \
  -H 'Content-Type: application/json' \
  -d '{"expectedTotalCents":'"$TOTAL"',"shipping":{"useSaved":true},"billing":{"sameAsShipping":true},"payment":{"useSaved":true}}'

# Purchase history
curl "$API/me/orders" -H "Authorization: Bearer $TOKEN"

# More than is in stock (counting what is already in the cart): 409 INSUFFICIENT_STOCK, cart unchanged
curl -X POST "$API/cart/items" -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"productId":1,"qty":999}'

# A customer calling an admin route: 403 FORBIDDEN
curl "$API/admin/orders" -H "Authorization: Bearer $TOKEN"
```
