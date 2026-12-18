import type { ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react'
import { Card, cx, Skeleton } from '../../../ui'

/** A card-wrapped data table that scrolls sideways on small screens. */
export function Table({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <Card className="overflow-x-auto p-0">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </Card>
  )
}

export function Th({ className, ...rest }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cx('border-b border-line bg-cream-dark/60 px-4 py-3 font-semibold', className)}
      {...rest}
    />
  )
}

export function Td({ className, ...rest }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cx('border-t border-line px-4 py-3', className)} {...rest} />
}

/** Right-aligned number cell; tabular figures so columns line up. */
export function NumTd({ className, ...rest }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <Td className={cx('text-right tabular-nums', className)} {...rest} />
}

export function TableSkeleton({ label, rows = 6 }: { label: string; rows?: number }) {
  return (
    <div role="status" aria-label={label} className="space-y-2">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-11 w-full" />
      ))}
    </div>
  )
}
