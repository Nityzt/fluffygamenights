import { useState, type ReactNode } from 'react'
import { Button, Drawer } from '../../../ui'
import type { SortKey } from '../useCatalogParams'
import { SortSelect } from './SortSelect'

export function CatalogToolbar({
  totalItems,
  sort,
  onSortChange,
  filters,
}: {
  /** Undefined while the first page is still loading. */
  totalItems: number | undefined
  sort: SortKey
  onSortChange: (sort: SortKey) => void
  /** Filter panel content, shown in a drawer on small screens. */
  filters: ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <p aria-live="polite" className="text-ink-soft">
        {totalItems === undefined ? ' ' : `${totalItems} ${totalItems === 1 ? 'game' : 'games'}`}
      </p>
      <div className="flex items-center gap-3">
        <Button variant="secondary" className="lg:hidden" onClick={() => setOpen(true)}>
          Filters
        </Button>
        <SortSelect value={sort} onChange={onSortChange} />
      </div>
      <Drawer open={open} onClose={() => setOpen(false)} title="Filters">
        {filters}
      </Drawer>
    </div>
  )
}
