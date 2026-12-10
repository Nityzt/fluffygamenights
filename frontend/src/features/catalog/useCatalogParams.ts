import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import type { ProductListParams } from './api'

export type SortKey = NonNullable<ProductListParams['sort']>

export const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: 'name_asc', label: 'Name A→Z' },
  { value: 'name_desc', label: 'Name Z→A' },
  { value: 'price_asc', label: 'Price low→high' },
  { value: 'price_desc', label: 'Price high→low' },
]
export const DEFAULT_SORT: SortKey = 'name_asc'

export function parseSort(value: string | null): SortKey {
  return SORT_OPTIONS.find((o) => o.value === value)?.value ?? DEFAULT_SORT
}

export interface CatalogParams {
  q: string
  category: string
  brand: string
  sort: SortKey
  /** 0-based, as the API expects. */
  page: number
}

/** Catalog filter/sort/page state, kept in the URL so it survives navigation ("continue shopping"). */
export function useCatalogParams() {
  const [searchParams, setSearchParams] = useSearchParams()

  const params = useMemo<CatalogParams>(() => {
    const page = Number.parseInt(searchParams.get('page') ?? '', 10)
    return {
      q: searchParams.get('q') ?? '',
      category: searchParams.get('category') ?? '',
      brand: searchParams.get('brand') ?? '',
      sort: parseSort(searchParams.get('sort')),
      page: Number.isFinite(page) && page > 0 ? page : 0,
    }
  }, [searchParams])

  /** Applies changes to the URL; empty/default values are dropped to keep URLs clean. */
  const update = useCallback(
    (changes: Partial<CatalogParams>, { resetPage = true } = {}) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        for (const [key, value] of Object.entries(changes)) {
          const isDefault =
            value === '' || value === 0 || (key === 'sort' && value === DEFAULT_SORT)
          if (isDefault) next.delete(key)
          else next.set(key, String(value))
        }
        if (resetPage && !('page' in changes)) next.delete('page')
        return next
      })
    },
    [setSearchParams],
  )

  return {
    params,
    setQuery: (q: string) => update({ q }),
    setCategory: (category: string) => update({ category }),
    setBrand: (brand: string) => update({ brand }),
    setSort: (sort: SortKey) => update({ sort }),
    /** `page` is 0-based. */
    setPage: (page: number) => update({ page }, { resetPage: false }),
    clearAll: () => setSearchParams(new URLSearchParams()),
    hasFilters: params.q !== '' || params.category !== '' || params.brand !== '',
  }
}
