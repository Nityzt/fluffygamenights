import { useSearchParams } from 'react-router'
import { useDocumentTitle } from '../../../lib/useDocumentTitle'
import { Tabs, type TabItem } from '../../../ui'
import { useUpdateMe } from '../api'
import { useAuth } from '../useAuth'
import { DetailsTab } from '../components/DetailsTab'
import { OrdersTab } from '../components/OrdersTab'
import { PasswordTab } from '../components/PasswordTab'

const TAB_IDS = ['details', 'password', 'orders'] as const

export function ProfilePage() {
  useDocumentTitle('My account')
  const { user } = useAuth()
  const updateMe = useUpdateMe()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') ?? 'details'

  // RequireAuth guarantees a user; this keeps the types honest.
  if (!user) return null

  const tabs: TabItem[] = [
    {
      id: 'details',
      label: 'Details',
      panel: <DetailsTab me={user} save={updateMe.mutateAsync} />,
    },
    { id: 'password', label: 'Password', panel: <PasswordTab /> },
    { id: 'orders', label: 'Orders', panel: <OrdersTab /> },
  ]

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-6 text-3xl font-bold">My account</h1>
      <Tabs
        label="Account sections"
        tabs={tabs}
        value={TAB_IDS.includes(tab as (typeof TAB_IDS)[number]) ? tab : 'details'}
        onChange={(id) => setParams(id === 'details' ? {} : { tab: id }, { replace: true })}
      />
    </div>
  )
}
