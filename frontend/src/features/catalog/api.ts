import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api, unwrap } from '../../api/client'
import type { components, operations } from '../../api/schema'

export type Product = components['schemas']['Product']
export type ProductListParams = NonNullable<operations['listProducts']['parameters']['query']>

export function useProducts(params: ProductListParams) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => unwrap(api.GET('/products', { params: { query: params } })),
    placeholderData: keepPreviousData,
  })
}

export function useProduct(id: number) {
  return useQuery({
    queryKey: ['product', id],
    queryFn: () => unwrap(api.GET('/products/{id}', { params: { path: { id } } })),
    enabled: Number.isFinite(id),
  })
}

export function useBestsellers(limit = 8) {
  return useQuery({
    queryKey: ['products', 'bestsellers', limit],
    queryFn: () => unwrap(api.GET('/products/bestsellers', { params: { query: { limit } } })),
    placeholderData: keepPreviousData,
  })
}

export const categoriesQuery = {
  queryKey: ['categories'],
  queryFn: () => unwrap(api.GET('/categories')),
}

export function useCategories() {
  return useQuery(categoriesQuery)
}

/** A category's display name ("Card Games") from its slug ("card-games"); the slug until loaded. */
export function useCategoryName(slug: string) {
  const categories = useCategories()
  return categories.data?.find((c) => c.slug === slug)?.name ?? slug
}

export function useBrands() {
  return useQuery({
    queryKey: ['brands'],
    queryFn: () => unwrap(api.GET('/brands')),
  })
}
