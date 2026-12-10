import { useBestsellers } from '../api'
import { ProductCard } from './ProductCard'
import { Skeleton } from '../../../ui'

export function BestsellersStrip({ limit = 8 }: { limit?: number }) {
  const { data, isPending, isError } = useBestsellers(limit)
  if (isError) return null // Non-essential; the rest of the page still works.
  const ids = new Set(data?.map((p) => p.id))
  return (
    <section aria-labelledby="bestsellers-heading">
      <h2 id="bestsellers-heading" className="mb-4 text-2xl font-bold">
        Bestsellers
      </h2>
      <ul className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4">
        {isPending
          ? Array.from({ length: 4 }, (_, i) => (
              <li key={i} className="w-60 shrink-0">
                <Skeleton className="h-80 w-full" />
              </li>
            ))
          : data.map((p) => (
              <li key={p.id} className="w-60 shrink-0 snap-start">
                <ProductCard product={p} bestsellerIds={ids} />
              </li>
            ))}
      </ul>
    </section>
  )
}
