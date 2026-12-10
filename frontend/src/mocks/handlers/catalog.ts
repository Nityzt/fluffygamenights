import { delay, http, HttpResponse } from 'msw'
import { bestsellers, brands, categories, getProduct, listProducts, type SortKey } from '../db'

/** Small simulated latency, browser only (keeps tests fast). */
const latency = () =>
  typeof window !== 'undefined' && !navigator.userAgent.includes('jsdom') ? delay(150) : undefined

const notFound = () =>
  HttpResponse.json(
    { code: 'NOT_FOUND', message: 'Product not found', details: [] },
    { status: 404 },
  )

const num = (v: string | null) => (v === null || v === '' ? undefined : Number(v))

export const catalogHandlers = [
  http.get('/api/products', async ({ request }) => {
    await latency()
    const u = new URL(request.url).searchParams
    return HttpResponse.json(
      listProducts({
        q: u.get('q') ?? undefined,
        category: u.get('category') ?? undefined,
        brand: u.get('brand') ?? undefined,
        mechanic: u.get('mechanic') ?? undefined,
        sort: (u.get('sort') as SortKey | null) ?? undefined,
        page: num(u.get('page')),
        size: num(u.get('size')),
      }),
    )
  }),
  // Must be registered before '/api/products/:id'.
  http.get('/api/products/bestsellers', async ({ request }) => {
    await latency()
    const limit = num(new URL(request.url).searchParams.get('limit'))
    return HttpResponse.json(bestsellers(limit))
  }),
  http.get('/api/products/:id', async ({ params }) => {
    await latency()
    const product = getProduct(Number(params.id))
    return product ? HttpResponse.json(product) : notFound()
  }),
  http.get('/api/categories', async () => {
    await latency()
    return HttpResponse.json(categories())
  }),
  http.get('/api/brands', async () => {
    await latency()
    return HttpResponse.json(brands())
  }),
]
