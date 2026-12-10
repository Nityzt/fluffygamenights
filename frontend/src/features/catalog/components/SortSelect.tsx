import { Select } from '../../../ui'
import { parseSort, SORT_OPTIONS, type SortKey } from '../useCatalogParams'

export function SortSelect({
  value,
  onChange,
}: {
  value: SortKey
  onChange: (sort: SortKey) => void
}) {
  return (
    <Select
      label="Sort by"
      value={value}
      onChange={(e) => onChange(parseSort(e.target.value))}
      className="flex items-center gap-2 [&>label]:mb-0 [&>label]:whitespace-nowrap"
    >
      {SORT_OPTIONS.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </Select>
  )
}
