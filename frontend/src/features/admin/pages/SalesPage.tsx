import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { messageForError } from '../../../api/errors'
import { formatDate } from '../../../lib/date'
import { formatCents } from '../../../lib/money'
import { useDocumentTitle } from '../../../lib/useDocumentTitle'
import { Button, Card, EmptyState, ErrorState, Input, Pagination, Select } from '../../../ui'
import { StatusBadge } from '../../auth/components/StatusBadge'
import { fetchAllSales, useAllCustomers, useAllProducts, useSales, type SalesFilter } from '../api'
import { NumTd, Table, TableSkeleton, Td, Th } from '../components/Table'
import { downloadSalesCsv, downloadSalesPdf, today } from '../report'

const PAGE_SIZE = 20
const FILTER_KEYS = ['customerId', 'productId', 'from', 'to'] as const

const idParam = (value: string | null) => (value && /^\d+$/.test(value) ? Number(value) : undefined)
const dateParam = (value: string | null) =>
  value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined

/** Filters and page live in the URL, so a filtered view can be reloaded or shared. */
function useSalesParams() {
  const [params, setParams] = useSearchParams()
  const filter: SalesFilter = {
    customerId: idParam(params.get('customerId')),
    productId: idParam(params.get('productId')),
    from: dateParam(params.get('from')),
    to: dateParam(params.get('to')),
  }
  const page = idParam(params.get('page')) ?? 0

  function update(changes: Record<string, string | number | undefined>) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value === undefined || value === '') next.delete(key)
      else next.set(key, String(value))
    }
    if (!('page' in changes)) next.delete('page')
    setParams(next, { replace: true })
  }
  return { filter, page, update }
}

function Filters({
  filter,
  update,
}: {
  filter: SalesFilter
  update: (changes: Record<string, string | number | undefined>) => void
}) {
  const customers = useAllCustomers()
  const products = useAllProducts()
  const active = FILTER_KEYS.some((k) => filter[k] !== undefined)
  return (
    <Card className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto_auto_auto] lg:items-end">
      <Select
        label="Customer"
        value={filter.customerId ?? ''}
        onChange={(e) => update({ customerId: e.target.value })}
      >
        <option value="">All customers</option>
        {customers.data?.map((c) => (
          <option key={c.id} value={c.id}>
            {c.firstName} {c.lastName} ({c.email})
          </option>
        ))}
      </Select>
      <Select
        label="Product"
        value={filter.productId ?? ''}
        onChange={(e) => update({ productId: e.target.value })}
      >
        <option value="">All products</option>
        {products.data?.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </Select>
      <Input
        label="From"
        type="date"
        max={filter.to ?? today()}
        value={filter.from ?? ''}
        onChange={(e) => update({ from: e.target.value })}
      />
      <Input
        label="To"
        type="date"
        min={filter.from}
        max={today()}
        value={filter.to ?? ''}
        onChange={(e) => update({ to: e.target.value })}
      />
      <Button
        variant="ghost"
        disabled={!active}
        onClick={() => update(Object.fromEntries(FILTER_KEYS.map((k) => [k, undefined])))}
      >
        Clear filters
      </Button>
    </Card>
  )
}

/** Human-readable filter line for the PDF report. */
function useFilterLabel(filter: SalesFilter) {
  const customers = useAllCustomers()
  const products = useAllProducts()
  const parts: string[] = []
  if (filter.customerId) {
    const c = customers.data?.find((x) => x.id === filter.customerId)
    parts.push(`customer ${c ? `${c.firstName} ${c.lastName}` : `#${filter.customerId}`}`)
  }
  if (filter.productId) {
    const p = products.data?.find((x) => x.id === filter.productId)
    parts.push(`product ${p ? p.name : `#${filter.productId}`}`)
  }
  if (filter.from || filter.to)
    parts.push(`dates ${filter.from ?? 'start'} to ${filter.to ?? 'today'}`)
  return parts.length ? parts.join(', ') : 'all sales'
}

function ExportButtons({ filter }: { filter: SalesFilter }) {
  const [busy, setBusy] = useState<'csv' | 'pdf' | null>(null)
  const filterLabel = useFilterLabel(filter)

  async function run(kind: 'csv' | 'pdf') {
    setBusy(kind)
    try {
      const sales = await fetchAllSales(filter)
      const name = `fgn-sales-${today()}.${kind}`
      if (kind === 'csv') downloadSalesCsv(sales, name)
      else await downloadSalesPdf(sales, filterLabel, name)
      toast.success(`Downloaded ${sales.length} orders as ${kind.toUpperCase()}`)
    } catch (e) {
      toast.error(messageForError(e))
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="flex gap-2">
      <Button
        variant="secondary"
        loading={busy === 'csv'}
        disabled={busy !== null}
        onClick={() => run('csv')}
      >
        Export CSV
      </Button>
      <Button
        variant="secondary"
        loading={busy === 'pdf'}
        disabled={busy !== null}
        onClick={() => run('pdf')}
      >
        Export PDF
      </Button>
    </div>
  )
}

export function SalesPage() {
  useDocumentTitle('Sales history')
  const { filter, page, update } = useSalesParams()
  const sales = useSales(filter, page, PAGE_SIZE)

  return (
    <section aria-labelledby="sales-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="sales-heading" className="text-2xl font-semibold">
          Sales history
        </h2>
        <ExportButtons filter={filter} />
      </div>
      <Filters filter={filter} update={update} />

      {sales.isError ? (
        <ErrorState error={sales.error} onRetry={() => sales.refetch()} />
      ) : !sales.data ? (
        <TableSkeleton label="Loading sales" />
      ) : sales.data.items.length === 0 ? (
        <EmptyState title="No sales found" body="No orders match these filters." />
      ) : (
        <>
          <p className="text-sm text-ink-soft">
            {sales.data.totalItems} {sales.data.totalItems === 1 ? 'order' : 'orders'}
          </p>
          <Table caption="Sales history">
            <thead>
              <tr>
                <Th>Order</Th>
                <Th>Date</Th>
                <Th>Customer</Th>
                <Th className="text-right">Items</Th>
                <Th>Status</Th>
                <Th className="text-right">Total</Th>
              </tr>
            </thead>
            <tbody>
              {sales.data.items.map((s) => (
                <tr key={s.id} className="hover:bg-cream">
                  <Td>
                    <Link
                      to={`/admin/orders/${s.id}`}
                      className="font-semibold text-primary hover:underline"
                    >
                      {s.orderNumber}
                    </Link>
                  </Td>
                  <Td>
                    <time dateTime={s.createdAt}>{formatDate(s.createdAt)}</time>
                  </Td>
                  <Td>
                    <Link to={`/admin/customers/${s.userId}`} className="hover:underline">
                      {s.customerName}
                    </Link>
                    <span className="block text-ink-soft">{s.customerEmail}</span>
                  </Td>
                  <NumTd>{s.itemCount}</NumTd>
                  <Td>
                    <StatusBadge status={s.status} />
                  </Td>
                  <NumTd className="font-semibold">{formatCents(s.totalCents)}</NumTd>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pagination
            page={page}
            totalPages={sales.data.totalPages}
            onPageChange={(p) => update({ page: p || undefined })}
          />
        </>
      )}
    </section>
  )
}
