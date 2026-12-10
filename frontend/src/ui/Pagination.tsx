import { Button } from './Button'
import { cx } from './cx'

export interface PaginationProps {
  /** 0-based current page. */
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

/** Prev/next plus numbered pages (windowed with ellipses). Page numbers are shown 1-based. */
export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null

  const pages: Array<number | 'gap-start' | 'gap-end'> = []
  for (let i = 0; i < totalPages; i++) {
    if (i === 0 || i === totalPages - 1 || Math.abs(i - page) <= 1) pages.push(i)
    else if (i < page && pages.at(-1) !== 'gap-start') pages.push('gap-start')
    else if (i > page && pages.at(-1) !== 'gap-end') pages.push('gap-end')
  }

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-1">
      <Button
        variant="secondary"
        size="sm"
        disabled={page <= 0}
        onClick={() => onPageChange(page - 1)}
      >
        Previous
      </Button>
      {pages.map((p) =>
        typeof p === 'string' ? (
          <span key={p} aria-hidden className="px-1 text-ink-soft">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            aria-label={`Page ${p + 1}`}
            aria-current={p === page ? 'page' : undefined}
            onClick={() => onPageChange(p)}
            className={cx(
              'size-8 rounded-lg text-sm font-semibold',
              p === page ? 'bg-primary text-white' : 'hover:bg-cream-dark',
            )}
          >
            {p + 1}
          </button>
        ),
      )}
      <Button
        variant="secondary"
        size="sm"
        disabled={page >= totalPages - 1}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </Button>
    </nav>
  )
}
