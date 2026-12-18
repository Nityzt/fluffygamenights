import { Link, useParams } from 'react-router'
import { ApiError } from '../../../api/errors'
import { NotFoundPage } from '../../../app/NotFoundPage'
import { useDocumentTitle } from '../../../lib/useDocumentTitle'
import { Card, ErrorState, Skeleton } from '../../../ui'
import { OrderView } from '../../auth/pages/OrderDetailPage'
import { useAdminOrder, useCustomer } from '../api'

function CustomerCard({ userId }: { userId: number }) {
  const customer = useCustomer(userId)
  return (
    <Card className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-sm uppercase tracking-wide text-ink-soft">Customer</h2>
        {customer.data ? (
          <p>
            <span className="font-semibold">
              {customer.data.firstName} {customer.data.lastName}
            </span>{' '}
            <span className="text-ink-soft">{customer.data.email}</span>
          </p>
        ) : customer.isError ? (
          // e.g. the order was placed by an administrator account, which isn't a customer.
          <p className="text-ink-soft">Account #{userId} isn't a customer account.</p>
        ) : (
          <Skeleton className="mt-1 h-5 w-56" />
        )}
      </div>
      {!customer.isError && (
        <Link
          to={`/admin/customers/${userId}`}
          className="font-semibold text-primary hover:underline"
        >
          View account
        </Link>
      )}
    </Card>
  )
}

export function AdminOrderPage() {
  const { id } = useParams()
  const orderId = /^\d+$/.test(id ?? '') ? Number(id) : NaN
  const order = useAdminOrder(orderId)
  useDocumentTitle(order.data ? `Order ${order.data.orderNumber}` : 'Order')

  if (Number.isNaN(orderId)) return <NotFoundPage />
  if (order.isError) {
    return order.error instanceof ApiError && order.error.status === 404 ? (
      <NotFoundPage />
    ) : (
      <ErrorState error={order.error} onRetry={() => order.refetch()} />
    )
  }
  if (!order.data) {
    return (
      <div role="status" aria-label="Loading order" className="mx-auto max-w-3xl space-y-3">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-56 w-full" />
      </div>
    )
  }
  return (
    <OrderView order={order.data} back={{ to: '/admin/sales', label: 'Back to sales' }}>
      <CustomerCard userId={order.data.userId} />
    </OrderView>
  )
}
