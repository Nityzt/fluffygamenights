import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { ApiError, messageForError } from '../../../api/errors'
import { formatDate } from '../../../lib/date'
import { formatCents } from '../../../lib/money'
import { useDebouncedValue } from '../../../lib/useDebouncedValue'
import { useDocumentTitle } from '../../../lib/useDocumentTitle'
import {
  Badge,
  Button,
  Drawer,
  EmptyState,
  ErrorState,
  Input,
  Pagination,
  Select,
  Tabs,
} from '../../../ui'
import { useCategories, type Product } from '../../catalog/api'
import { useAdminProducts, useAllProducts, useChangeStock, useInventoryHistory } from '../api'
import { AddProductForm } from '../components/AddProductForm'
import { NumTd, Table, TableSkeleton, Td, Th } from '../components/Table'

function StockBadge({ product }: { product: Product }) {
  if (product.stock === 0) return <Badge variant="danger">Out</Badge>
  if (product.stock <= product.lowStockThreshold) return <Badge variant="warning">Low</Badge>
  return null
}

/** Amount box plus Add / Remove: one PATCH with a positive or negative delta. */
function StockAdjuster({ product }: { product: Product }) {
  const [amount, setAmount] = useState('')
  const change = useChangeStock()
  const n = /^\d+$/.test(amount) ? Number(amount) : 0

  function apply(sign: 1 | -1, e?: FormEvent) {
    e?.preventDefault()
    if (n <= 0) return
    change.mutate(
      { product, delta: sign * n },
      {
        onSuccess: (p) => {
          toast.success(`${p.name}: stock ${sign > 0 ? 'added' : 'removed'}, now ${p.stock}`)
          setAmount('')
        },
        // The server's own message says how much stock there is ("Only 3 in stock").
        onError: (err) => toast.error(err instanceof ApiError ? err.message : messageForError(err)),
      },
    )
  }

  return (
    <form onSubmit={(e) => apply(1, e)} className="flex items-center justify-end gap-1">
      <label htmlFor={`stock-${product.id}`} className="sr-only">
        Amount for {product.name}
      </label>
      <input
        id={`stock-${product.id}`}
        inputMode="numeric"
        placeholder="Qty"
        value={amount}
        onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
        className="h-8 w-16 rounded-lg border border-line bg-paper px-2 text-right tabular-nums"
      />
      <Button
        size="sm"
        type="submit"
        disabled={n <= 0 || change.isPending}
        aria-label={`Add stock to ${product.name}`}
      >
        + Add
      </Button>
      <Button
        size="sm"
        variant="secondary"
        disabled={n <= 0 || change.isPending}
        onClick={() => apply(-1)}
        aria-label={`Remove stock from ${product.name}`}
      >
        − Remove
      </Button>
    </form>
  )
}

function ProductsPanel({ onShowHistory }: { onShowHistory: (productId: number) => void }) {
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const [adding, setAdding] = useState(false)
  const search = useDebouncedValue(q.trim(), 300)
  const products = useAdminProducts(search, page)
  const categories = useCategories()
  const categoryName = (slug: string) => categories.data?.find((c) => c.slug === slug)?.name ?? slug

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Input
          label="Search products"
          type="search"
          className="w-full sm:w-80"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setPage(0)
          }}
        />
        <Button onClick={() => setAdding(true)}>Add product</Button>
      </div>

      {products.isError ? (
        <ErrorState error={products.error} onRetry={() => products.refetch()} />
      ) : !products.data ? (
        <TableSkeleton label="Loading products" />
      ) : products.data.items.length === 0 ? (
        <EmptyState title="No products found" />
      ) : (
        <>
          <Table caption="Products and stock">
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>Category</Th>
                <Th className="text-right">Price</Th>
                <Th className="text-right">Stock</Th>
                <Th className="text-right">Change stock</Th>
                <Th>
                  <span className="sr-only">History</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {products.data.items.map((p) => (
                <tr key={p.id} className="hover:bg-cream">
                  <Td>
                    {p.active ? (
                      <Link to={`/products/${p.id}`} className="font-semibold hover:underline">
                        {p.name}
                      </Link>
                    ) : (
                      <span className="font-semibold">{p.name}</span>
                    )}
                    <span className="block text-ink-soft">
                      {p.sku}
                      {!p.active && ' · inactive'}
                    </span>
                  </Td>
                  <Td>{categoryName(p.category)}</Td>
                  <NumTd>{formatCents(p.priceCents)}</NumTd>
                  <NumTd>
                    <span className="inline-flex items-center gap-2">
                      <StockBadge product={p} />
                      <span className="font-semibold">{p.stock}</span>
                    </span>
                  </NumTd>
                  <Td>
                    <StockAdjuster product={p} />
                  </Td>
                  <Td>
                    <button
                      type="button"
                      onClick={() => onShowHistory(p.id)}
                      aria-label={`Inventory history for ${p.name}`}
                      className="whitespace-nowrap font-semibold text-primary hover:underline"
                    >
                      History
                    </button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pagination page={page} totalPages={products.data.totalPages} onPageChange={setPage} />
        </>
      )}

      <Drawer open={adding} onClose={() => setAdding(false)} title="Add product" side="right">
        <AddProductForm onDone={() => setAdding(false)} />
      </Drawer>
    </div>
  )
}

const REASON_LABEL: Record<string, string> = {
  INITIAL: 'Initial stock',
  SALE: 'Sale',
  ADJUSTMENT: 'Adjustment',
}

function HistoryPanel({
  productId,
  onProductChange,
}: {
  productId: number | undefined
  onProductChange: (id: number | undefined) => void
}) {
  const [page, setPage] = useState(0)
  const products = useAllProducts()
  const history = useInventoryHistory(productId, page)

  return (
    <div className="space-y-4">
      <Select
        label="Product"
        className="w-full sm:w-80"
        value={productId ?? ''}
        onChange={(e) => {
          onProductChange(e.target.value ? Number(e.target.value) : undefined)
          setPage(0)
        }}
      >
        <option value="">All products</option>
        {products.data?.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </Select>

      {history.isError ? (
        <ErrorState error={history.error} onRetry={() => history.refetch()} />
      ) : !history.data ? (
        <TableSkeleton label="Loading inventory history" />
      ) : history.data.items.length === 0 ? (
        <EmptyState title="No stock changes yet" />
      ) : (
        <>
          <Table caption="Inventory history, newest first">
            <thead>
              <tr>
                <Th>Date</Th>
                <Th>Product</Th>
                <Th className="text-right">Change</Th>
                <Th className="text-right">Stock after</Th>
                <Th>Reason</Th>
                <Th>By</Th>
              </tr>
            </thead>
            <tbody>
              {history.data.items.map((e) => (
                <tr key={e.id}>
                  <Td>
                    <time dateTime={e.createdAt}>{formatDate(e.createdAt)}</time>
                  </Td>
                  <Td>
                    <span className="font-semibold">{e.name}</span>
                    <span className="block text-ink-soft">{e.sku}</span>
                  </Td>
                  <NumTd
                    className={
                      e.delta > 0 ? 'font-semibold text-success' : 'font-semibold text-accent-dark'
                    }
                  >
                    {e.delta > 0 ? `+${e.delta}` : `−${Math.abs(e.delta)}`}
                  </NumTd>
                  <NumTd>{e.stockAfter}</NumTd>
                  <Td>{REASON_LABEL[e.reason] ?? e.reason}</Td>
                  <Td className="text-ink-soft">{e.orderNumber ?? e.actorEmail ?? '—'}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pagination page={page} totalPages={history.data.totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}

export function InventoryPage() {
  useDocumentTitle('Inventory')
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'history' ? 'history' : 'products'
  const productParam = params.get('productId')
  const productId = productParam && /^\d+$/.test(productParam) ? Number(productParam) : undefined

  const showHistory = (id: number | undefined) =>
    setParams(id ? { tab: 'history', productId: String(id) } : { tab: 'history' }, {
      replace: true,
    })

  return (
    <section aria-labelledby="inventory-heading" className="space-y-4">
      <h2 id="inventory-heading" className="text-2xl font-semibold">
        Inventory
      </h2>
      <Tabs
        label="Inventory views"
        value={tab}
        onChange={(id) =>
          id === 'history' ? showHistory(productId) : setParams({}, { replace: true })
        }
        tabs={[
          {
            id: 'products',
            label: 'Products',
            panel: <ProductsPanel onShowHistory={showHistory} />,
          },
          {
            id: 'history',
            label: 'History',
            panel: <HistoryPanel productId={productId} onProductChange={showHistory} />,
          },
        ]}
      />
    </section>
  )
}
