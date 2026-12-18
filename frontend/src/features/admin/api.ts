import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from '../../api/client'
import type { components, operations } from '../../api/schema'
import type { Order, UpdateMeRequest } from '../auth/api'
import type { Product } from '../catalog/api'

export type Sale = components['schemas']['Sale']
export type Customer = components['schemas']['Me']
export type InventoryEvent = components['schemas']['InventoryEvent']
export type NewProductRequest = components['schemas']['NewProductRequest']
export type SalesFilter = Omit<
  NonNullable<operations['adminListSales']['parameters']['query']>,
  'page' | 'size'
>

/** All admin data lives under one key so a stock change or edit can refresh it in one go. */
const ADMIN = ['admin'] as const
/** The backend's largest page sizes; used to read whole lists for selects, reports and charts. */
const MAX_PAGE = 100
const MAX_PRODUCT_PAGE = 48 // products share the public catalogue's limit

/** Reads every page of a paged admin list. */
async function fetchAllPages<T>(
  load: (page: number) => Promise<{ items: T[]; totalPages: number }>,
): Promise<T[]> {
  const first = await load(0)
  const items = [...first.items]
  for (let page = 1; page < first.totalPages; page++) items.push(...(await load(page)).items)
  return items
}

// --- Sales ---------------------------------------------------------------

export function useSales(filter: SalesFilter, page: number, size = 20) {
  return useQuery({
    queryKey: [...ADMIN, 'sales', filter, { page, size }],
    queryFn: () =>
      unwrap(api.GET('/admin/orders', { params: { query: { ...filter, page, size } } })),
    placeholderData: keepPreviousData,
  })
}

export const fetchAllSales = (filter: SalesFilter) =>
  fetchAllPages((page) =>
    unwrap(api.GET('/admin/orders', { params: { query: { ...filter, page, size: MAX_PAGE } } })),
  )

export const fetchAdminOrder = (id: number) =>
  unwrap(api.GET('/admin/orders/{id}', { params: { path: { id } } }))

export function useAdminOrder(id: number) {
  return useQuery({
    queryKey: [...ADMIN, 'order', id],
    queryFn: () => fetchAdminOrder(id),
    enabled: Number.isInteger(id),
  })
}

/** Loads full orders (with items) a few at a time, so a long report doesn't flood the API. */
export async function fetchOrdersById(ids: number[], concurrency = 6): Promise<Order[]> {
  const orders: Order[] = new Array(ids.length)
  let next = 0
  async function worker() {
    while (next < ids.length) {
      const i = next++
      orders[i] = await fetchAdminOrder(ids[i])
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, ids.length) }, worker))
  return orders
}

// --- Customers -----------------------------------------------------------

export function useCustomers(q: string, page: number, size = 20) {
  return useQuery({
    queryKey: [...ADMIN, 'customers', { q, page, size }],
    queryFn: () =>
      unwrap(api.GET('/admin/customers', { params: { query: { q: q || undefined, page, size } } })),
    placeholderData: keepPreviousData,
  })
}

/** Every customer, for the sales-history filter. */
export function useAllCustomers() {
  return useQuery({
    queryKey: [...ADMIN, 'customers', 'all'],
    queryFn: () =>
      fetchAllPages((page) =>
        unwrap(api.GET('/admin/customers', { params: { query: { page, size: MAX_PAGE } } })),
      ),
  })
}

export function useCustomer(id: number) {
  return useQuery({
    queryKey: [...ADMIN, 'customer', id],
    queryFn: () => unwrap(api.GET('/admin/customers/{id}', { params: { path: { id } } })),
    enabled: Number.isInteger(id),
  })
}

export function useUpdateCustomer(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UpdateMeRequest) =>
      unwrap(api.PUT('/admin/customers/{id}', { params: { path: { id } }, body })),
    onSuccess: (customer) => {
      queryClient.setQueryData([...ADMIN, 'customer', id], customer)
      queryClient.invalidateQueries({ queryKey: [...ADMIN, 'customers'] })
    },
  })
}

// --- Products and inventory ----------------------------------------------

export function useAdminProducts(q: string, page: number, size = 20) {
  return useQuery({
    queryKey: [...ADMIN, 'products', { q, page, size }],
    queryFn: () =>
      unwrap(api.GET('/admin/products', { params: { query: { q: q || undefined, page, size } } })),
    placeholderData: keepPreviousData,
  })
}

export const fetchAllProducts = () =>
  fetchAllPages((page) =>
    unwrap(api.GET('/admin/products', { params: { query: { page, size: MAX_PRODUCT_PAGE } } })),
  )

/** Every product, including inactive ones: for filters and the sales charts. */
export function useAllProducts() {
  return useQuery({ queryKey: [...ADMIN, 'products', 'all'], queryFn: fetchAllProducts })
}

/** After any stock or catalogue change: refresh admin lists and the public catalogue. */
function useRefreshProducts() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: [...ADMIN, 'products'] })
    queryClient.invalidateQueries({ queryKey: [...ADMIN, 'history'] })
    queryClient.invalidateQueries({ queryKey: ['products'] })
    queryClient.invalidateQueries({ queryKey: ['product'] })
  }
}

export function useAddProduct() {
  const refresh = useRefreshProducts()
  return useMutation({
    mutationFn: (body: NewProductRequest) => unwrap(api.POST('/admin/products', { body })),
    onSuccess: refresh,
  })
}

export function useChangeStock() {
  const refresh = useRefreshProducts()
  return useMutation({
    mutationFn: ({ product, delta }: { product: Product; delta: number }) =>
      unwrap(
        api.PATCH('/admin/products/{id}/stock', {
          params: { path: { id: product.id } },
          body: { delta },
        }),
      ),
    onSuccess: refresh,
  })
}

export function useInventoryHistory(productId: number | undefined, page: number, size = 20) {
  return useQuery({
    queryKey: [...ADMIN, 'history', { productId, page, size }],
    queryFn: () =>
      unwrap(api.GET('/admin/inventory/history', { params: { query: { productId, page, size } } })),
    placeholderData: keepPreviousData,
  })
}
