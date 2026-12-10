# Fixtures

`products.json` is an array of `Product` objects (see `../openapi.yaml`): 24 games, ids 1..24, skus g001..g024.
It is shared by the frontend MSW mocks and the backend Flyway seed, so edit it in one place only.
Image files live in `frontend/public/img/<sku>.webp` and are referenced as `/img/<sku>.webp`.
Includes edge cases: 2 low-stock items, 1 out of stock, 1 inactive product.
