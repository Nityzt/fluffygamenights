import { Link } from 'react-router'
import { useDocumentTitle } from '../../../lib/useDocumentTitle'
import { buttonClasses, ErrorState, Skeleton } from '../../../ui'
import { useCategories } from '../api'
import { BestsellersStrip } from '../components/BestsellersStrip'

function CategoryTiles() {
  const { data, isPending, isError, error, refetch } = useCategories()
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {isPending
        ? Array.from({ length: 6 }, (_, i) => (
            <li key={i}>
              <Skeleton className="h-24 w-full" />
            </li>
          ))
        : data.map((c) => (
            <li key={c.slug}>
              <Link
                to={`/catalog?category=${encodeURIComponent(c.slug)}`}
                className="block rounded-2xl border border-line bg-paper p-5 shadow-tile transition-colors hover:bg-meeple-soft"
              >
                <span className="block font-display text-xl font-semibold">{c.name}</span>
                <span className="text-sm text-ink-soft">
                  {c.count} {c.count === 1 ? 'game' : 'games'}
                </span>
              </Link>
            </li>
          ))}
    </ul>
  )
}

export function HomePage() {
  useDocumentTitle()
  return (
    <div className="space-y-12">
      <section className="rounded-3xl bg-meeple-soft px-6 py-12 text-center sm:px-12">
        <h1 className="text-4xl font-bold sm:text-5xl">Make your next game night a good one</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-ink-soft">
          Cozy, clever and chaotic board games for family, friends and everyone who always
          volunteers to read the rules.
        </p>
        <Link to="/catalog" className={`${buttonClasses('primary', 'lg')} mt-6`}>
          Browse all games
        </Link>
      </section>

      <BestsellersStrip limit={8} />

      <section aria-labelledby="categories-heading">
        <h2 id="categories-heading" className="mb-4 text-2xl font-bold">
          Shop by category
        </h2>
        <CategoryTiles />
      </section>
    </div>
  )
}
