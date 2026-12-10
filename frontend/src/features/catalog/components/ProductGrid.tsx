import { Skeleton } from '../../../ui'
import type { Product } from '../api'
import { ProductCard } from './ProductCard'

const GRID = 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'

export function ProductGrid({
  products,
  bestsellerIds,
}: {
  products: Product[]
  bestsellerIds: ReadonlySet<number>
}) {
  return (
    <ul className={GRID}>
      {products.map((p) => (
        <li key={p.id}>
          <ProductCard product={p} bestsellerIds={bestsellerIds} />
        </li>
      ))}
    </ul>
  )
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className={GRID} role="status" aria-label="Loading games">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-line bg-paper">
          <Skeleton className="aspect-square w-full rounded-none" />
          <div className="space-y-2 p-4">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  )
}
