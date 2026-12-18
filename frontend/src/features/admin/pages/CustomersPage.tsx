import { useState } from 'react'
import { Link } from 'react-router'
import { maskedCard } from '../../../lib/card'
import { useDebouncedValue } from '../../../lib/useDebouncedValue'
import { useDocumentTitle } from '../../../lib/useDocumentTitle'
import { EmptyState, ErrorState, Input, Pagination } from '../../../ui'
import { useCustomers } from '../api'
import { Table, TableSkeleton, Td, Th } from '../components/Table'

export function CustomersPage() {
  useDocumentTitle('Customers')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const search = useDebouncedValue(q.trim(), 300)
  const customers = useCustomers(search, page)

  return (
    <section aria-labelledby="customers-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="customers-heading" className="text-2xl font-semibold">
          Customers
        </h2>
        <Input
          label="Search by name or email"
          type="search"
          className="w-full sm:w-80"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setPage(0)
          }}
        />
      </div>

      {customers.isError ? (
        <ErrorState error={customers.error} onRetry={() => customers.refetch()} />
      ) : !customers.data ? (
        <TableSkeleton label="Loading customers" />
      ) : customers.data.items.length === 0 ? (
        <EmptyState
          title="No customers found"
          body={search ? `Nothing matches “${search}”.` : undefined}
        />
      ) : (
        <>
          <Table caption="Customer accounts">
            <thead>
              <tr>
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Ships to</Th>
                <Th>Saved card</Th>
              </tr>
            </thead>
            <tbody>
              {customers.data.items.map((c) => (
                <tr key={c.id} className="hover:bg-cream">
                  <Td>
                    <Link
                      to={`/admin/customers/${c.id}`}
                      className="font-semibold text-primary hover:underline"
                    >
                      {c.firstName} {c.lastName}
                    </Link>
                  </Td>
                  <Td>{c.email}</Td>
                  <Td>
                    {c.shippingAddress ? (
                      `${c.shippingAddress.city}, ${c.shippingAddress.province}`
                    ) : (
                      <span className="text-ink-soft">Not set</span>
                    )}
                  </Td>
                  <Td>
                    {c.card ? maskedCard(c.card) : <span className="text-ink-soft">None</span>}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pagination page={page} totalPages={customers.data.totalPages} onPageChange={setPage} />
        </>
      )}
    </section>
  )
}
