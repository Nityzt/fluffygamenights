import { Button, cx } from '../../../ui'
import { useBrands, useCategories } from '../api'

interface Option {
  value: string
  label: string
  count?: number
}

/** Single-select list; `aria-pressed` buttons behave like radios without a form. */
function OptionList({
  legend,
  options,
  selected,
  onSelect,
  loading,
}: {
  legend: string
  options: Option[]
  selected: string
  onSelect: (value: string) => void
  loading: boolean
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-display text-lg font-semibold">{legend}</legend>
      {loading ? (
        <p className="text-sm text-ink-soft">Loading…</p>
      ) : (
        <ul className="space-y-1">
          {options.map((o) => {
            const isSelected = o.value === selected
            return (
              <li key={o.value || 'all'}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelect(o.value)}
                  className={cx(
                    'flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left',
                    isSelected ? 'bg-primary font-semibold text-white' : 'hover:bg-cream-dark',
                  )}
                >
                  <span>{o.label}</span>
                  {o.count !== undefined && (
                    <span className={cx('text-sm', isSelected ? 'text-white/80' : 'text-ink-soft')}>
                      {o.count}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </fieldset>
  )
}

export function FilterPanel({
  category,
  brand,
  onCategoryChange,
  onBrandChange,
  onClearAll,
}: {
  category: string
  brand: string
  onCategoryChange: (slug: string) => void
  onBrandChange: (name: string) => void
  onClearAll: () => void
}) {
  const categories = useCategories()
  const brands = useBrands()
  const total = categories.data?.reduce((sum, c) => sum + c.count, 0)

  return (
    <div className="space-y-6">
      <OptionList
        legend="Category"
        loading={categories.isPending}
        selected={category}
        onSelect={onCategoryChange}
        options={[
          { value: '', label: 'All', count: total },
          ...(categories.data ?? []).map((c) => ({ value: c.slug, label: c.name, count: c.count })),
        ]}
      />
      <OptionList
        legend="Brand"
        loading={brands.isPending}
        selected={brand}
        onSelect={onBrandChange}
        options={[
          { value: '', label: 'All brands' },
          ...(brands.data ?? []).map((b) => ({ value: b.name, label: b.name, count: b.count })),
        ]}
      />
      <Button variant="secondary" className="w-full" onClick={onClearAll}>
        Clear all
      </Button>
    </div>
  )
}
