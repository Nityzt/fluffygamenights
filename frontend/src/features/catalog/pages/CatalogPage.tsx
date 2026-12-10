import { useDocumentTitle } from '../../../lib/useDocumentTitle'
import { Button, EmptyState, ErrorState, Pagination } from '../../../ui'
import { useBestsellers, useCategories, useProducts } from '../api'
import { CatalogToolbar } from '../components/CatalogToolbar'
import { FilterPanel } from '../components/FilterPanel'
import { ProductGrid, ProductGridSkeleton } from '../components/ProductGrid'
import { useCatalogParams } from '../useCatalogParams'

const PAGE_SIZE = 12

export function CatalogPage() {
  const { params, setCategory, setBrand, setSort, setPage, clearAll, hasFilters } =
    useCatalogParams()
  const products = useProducts({
    q: params.q || undefined,
    category: params.category || undefined,
    brand: params.brand || undefined,
    sort: params.sort,
    page: params.page,
    size: PAGE_SIZE,
  })
  const bestsellers = useBestsellers(8)
  const categories = useCategories()

  const categoryName = categories.data?.find((c) => c.slug === params.category)?.name
  const heading = params.q
    ? `Results for "${params.q}"`
    : params.category
      ? (categoryName ?? params.category)
      : 'All games'
  useDocumentTitle(heading)

  const bestsellerIds = new Set(bestsellers.data?.map((p) => p.id))
  const filterPanel = (
    <FilterPanel
      category={params.category}
      brand={params.brand}
      onCategoryChange={setCategory}
      onBrandChange={setBrand}
      onClearAll={clearAll}
    />
  )

  function changePage(page: number) {
    setPage(page)
    window.scrollTo({ top: 0 })
  }

  let content
  if (products.isError) {
    content = <ErrorState error={products.error} onRetry={() => products.refetch()} />
  } else if (products.isPending) {
    content = <ProductGridSkeleton />
  } else if (products.data.items.length === 0) {
    content = (
      <EmptyState
        title="No games match"
        body="Try a different keyword or loosen your filters."
        action={hasFilters && <Button onClick={clearAll}>Clear filters</Button>}
      />
    )
  } else {
    content = (
      <>
        <div className={products.isPlaceholderData ? 'opacity-60 transition-opacity' : undefined}>
          <ProductGrid products={products.data.items} bestsellerIds={bestsellerIds} />
        </div>
        <div className="mt-8">
          <Pagination
            page={products.data.page}
            totalPages={products.data.totalPages}
            onPageChange={changePage}
          />
        </div>
      </>
    )
  }

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">{heading}</h1>
      <div className="lg:grid lg:grid-cols-[16rem_1fr] lg:gap-8">
        <aside aria-label="Filters" className="hidden lg:block">
          {filterPanel}
        </aside>
        <div>
          <CatalogToolbar
            totalItems={products.data?.totalItems}
            sort={params.sort}
            onSortChange={setSort}
            filters={filterPanel}
          />
          {content}
        </div>
      </div>
    </div>
  )
}
