import { NavLink, Outlet } from 'react-router'
import { cx } from '../../ui'

const SECTIONS = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/sales', label: 'Sales' },
  { to: '/admin/customers', label: 'Customers' },
  { to: '/admin/inventory', label: 'Inventory' },
]

/** Admin area: a section bar above every admin page. RequireAdmin wraps it in the router. */
export function AdminLayout() {
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-bold">Store admin</h1>
        <nav
          aria-label="Admin sections"
          className="flex flex-wrap gap-1 rounded-2xl bg-cream-dark p-1"
        >
          {SECTIONS.map((s) => (
            <NavLink
              key={s.to}
              to={s.to}
              end={s.end}
              className={({ isActive }) =>
                cx(
                  'rounded-xl px-4 py-2 font-semibold',
                  isActive ? 'bg-paper text-primary shadow-tile' : 'text-ink-soft hover:text-ink',
                )
              }
            >
              {s.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <Outlet />
    </div>
  )
}
