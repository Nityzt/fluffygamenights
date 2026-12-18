import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { formatCents } from '../../../lib/money'
import { useDocumentTitle } from '../../../lib/useDocumentTitle'
import { buttonClasses, Card, cx, EmptyState, ErrorState, Input, Skeleton } from '../../../ui'
import { categoriesQuery } from '../../catalog/api'
import { fetchAllProducts, fetchAllSales, fetchOrdersById } from '../api'
import { RankedBars, RevenueByDay } from '../components/Charts'
import { addDays, summarize, today } from '../report'

const PRESETS = [7, 30, 90] as const

/**
 * Sales summary for a date range, built in the browser from the sales history and each
 * order's line items (the backend has no analytics endpoint).
 */
function useSalesSummary(from: string, to: string) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: ['admin', 'summary', { from, to }],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const [sales, products, categories] = await Promise.all([
        fetchAllSales({ from, to }),
        fetchAllProducts(),
        queryClient.ensureQueryData(categoriesQuery),
      ])
      const orders = await fetchOrdersById(sales.map((s) => s.id))
      const names = new Map(categories.map((c) => [c.slug, c.name]))
      return summarize(orders, products, (slug) => names.get(slug) ?? slug, from, to)
    },
  })
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </Card>
  )
}

export function DashboardPage() {
  useDocumentTitle('Admin dashboard')
  const [to, setTo] = useState(today)
  const [from, setFrom] = useState(() => addDays(today(), -29))
  const summary = useSalesSummary(from, to)
  const data = summary.data

  function preset(days: number) {
    const end = today()
    setTo(end)
    setFrom(addDays(end, -(days - 1)))
  }
  const activePreset =
    to === today() ? PRESETS.find((d) => addDays(to, -(d - 1)) === from) : undefined

  return (
    <section aria-labelledby="dashboard-heading" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="dashboard-heading" className="text-2xl font-semibold">
          Sales summary
        </h2>
        <div className="flex flex-wrap items-end gap-3">
          <div role="group" aria-label="Quick ranges" className="flex gap-1">
            {PRESETS.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={activePreset === d}
                onClick={() => preset(d)}
                className={cx(
                  'h-10 rounded-xl px-3 text-sm font-semibold',
                  activePreset === d
                    ? 'bg-primary text-white'
                    : 'border border-line bg-paper hover:bg-cream-dark',
                )}
              >
                {d} days
              </button>
            ))}
          </div>
          <Input
            label="From"
            type="date"
            max={to}
            value={from}
            onChange={(e) => e.target.value && setFrom(e.target.value)}
          />
          <Input
            label="To"
            type="date"
            min={from}
            max={today()}
            value={to}
            onChange={(e) => e.target.value && setTo(e.target.value)}
          />
        </div>
      </div>

      {summary.isError ? (
        <ErrorState error={summary.error} onRetry={() => summary.refetch()} />
      ) : !data ? (
        <div role="status" aria-label="Loading sales summary" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <Skeleton className="h-72 w-full" />
        </div>
      ) : data.orders === 0 ? (
        <EmptyState
          title="No sales in this period"
          body="Pick a wider date range, or place an order from the store."
        />
      ) : (
        <div className={cx('space-y-6', summary.isFetching && 'opacity-60')}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <Card>
              <p className="text-sm text-ink-soft">Revenue before tax</p>
              <p className="mt-1 text-5xl font-semibold">{formatCents(data.revenueCents)}</p>
            </Card>
            <Stat label="Orders" value={String(data.orders)} />
            <Stat label="Games sold" value={String(data.units)} />
            <Stat
              label="Average order"
              value={formatCents(Math.round(data.revenueCents / data.orders))}
            />
          </div>
          <RevenueByDay days={data.byDay} />
          <div className="grid gap-6 lg:grid-cols-2">
            <RankedBars
              title="Top games by revenue"
              caption={`Top ${data.topProducts.length}, before tax`}
              buckets={data.topProducts}
              nameHeader="Game"
            />
            <RankedBars
              title="Revenue by category"
              caption="Before tax"
              buckets={data.byCategory}
              nameHeader="Category"
            />
          </div>
          <p className="text-sm text-ink-soft">
            Need a file?{' '}
            <Link
              to={`/admin/sales?from=${from}&to=${to}`}
              className={cx(buttonClasses('ghost', 'sm'), 'text-primary')}
            >
              Export these sales as CSV or PDF
            </Link>
          </p>
        </div>
      )}
    </section>
  )
}
