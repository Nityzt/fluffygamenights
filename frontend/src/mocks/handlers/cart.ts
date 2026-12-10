import { http, HttpResponse } from 'msw'
import { getProduct } from '../db'

// Stub: the real cart comes later.
export const cartHandlers = [
  http.post('/api/cart/items', async ({ request }) => {
    const { productId, qty } = (await request.json()) as { productId: number; qty: number }
    const product = getProduct(productId)
    if (!product) {
      return HttpResponse.json(
        { code: 'PRODUCT_UNAVAILABLE', message: 'Product unavailable', details: [] },
        { status: 409 },
      )
    }
    if (qty > product.stock) {
      return HttpResponse.json(
        {
          code: 'INSUFFICIENT_STOCK',
          message: 'Not enough stock',
          details: [
            { productId, issue: 'insufficient stock', requested: qty, available: product.stock },
          ],
        },
        { status: 409 },
      )
    }
    return HttpResponse.json({ ok: true }, { status: 201 })
  }),
]
