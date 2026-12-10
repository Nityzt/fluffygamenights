# Fixtures

`products.json` is an array of `Product` objects (see `../openapi.yaml`): 40 games, ids 1..40, skus g001..g040.
It is shared by the frontend MSW mocks and the backend Flyway seed, so edit it in one place only.
Image files live in `frontend/public/img/<sku>.webp` and are referenced as `/img/<sku>.webp`.
Includes edge cases: 2 low-stock items (g011, g019), 1 out of stock (g013), 1 inactive product (g017).
