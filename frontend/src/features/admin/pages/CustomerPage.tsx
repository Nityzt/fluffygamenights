import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError } from '../../../api/errors'
import { NotFoundPage } from '../../../app/NotFoundPage'
import { formatDate } from '../../../lib/date'
import { formatCents } from '../../../lib/money'
import { useDocumentTitle } from '../../../lib/useDocumentTitle'
import { EmptyState, ErrorState, Pagination, Skeleton } from '../../../ui'
import { DetailsTab } from '../../auth/components/DetailsTab'
import { StatusBadge } from '../../auth/components/StatusBadge'
import { useCustomer, useSales, useUpdateCustomer } from '../api'
import { NumTd, Table, TableSkeleton, Td, Th } from '../components/Table'

function PurchaseHistory({ customerId }: { customerId: number }) {
  const [page, setPage] = useState(0)
  const sales = useSales({ customerId }, page, 10)

  if (sales.isError) return <ErrorState error={sales.error} onRetry={() => sales.refetch()} />
  if (!sales.data) return <TableSkeleton label="Loading purchase history" rows={3} />
  if (sales.data.items.length === 0) return <EmptyState title="No orders yet" />
  return (
    <div className="space-y-3">
      <Table caption="Purchase history">
        <thead>
          <tr>
            <Th>Order</Th>
            <Th>Date</Th>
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
              <NumTd>{s.itemCount}</NumTd>
              <Td>
                <StatusBadge status={s.status} />
              </Td>
              <NumTd className="font-semibold">{formatCents(s.totalCents)}</NumTd>
            </tr>
          ))}
        </tbody>
      </Table>
      <Pagination page={page} totalPages={sales.data.totalPages} onPageChange={setPage} />
    </div>
  )
}

export function CustomerPage() {
  const { id } = useParams()
  const customerId = /^\d+$/.test(id ?? '') ? Number(id) : NaN
  const customer = useCustomer(customerId)
  const update = useUpdateCustomer(customerId)
  useDocumentTitle(
    customer.data ? `${customer.data.firstName} ${customer.data.lastName}` : 'Customer',
  )

  if (Number.isNaN(customerId)) return <NotFoundPage />
  if (customer.isError) {
    return customer.error instanceof ApiError && customer.error.status === 404 ? (
      <NotFoundPage />
    ) : (
      <ErrorState error={customer.error} onRetry={() => customer.refetch()} />
    )
  }
  if (!customer.data) {
    return (
      <div role="status" aria-label="Loading customer" className="space-y-3">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }
  return (
    <div className="space-y-8">
      <nav aria-label="Breadcrumb" className="text-sm text-ink-soft">
        <Link to="/admin/customers" className="hover:underline">
          ← Back to customers
        </Link>
      </nav>
      <section aria-label="Account details">
        <DetailsTab me={customer.data} save={update.mutateAsync} />
      </section>
      <section aria-labelledby="history-heading" className="space-y-3">
        <h2 id="history-heading" className="text-2xl font-semibold">
          Purchase history
        </h2>
        <PurchaseHistory customerId={customerId} />
      </section>
    </div>
  )
}
