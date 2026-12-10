import type { HTMLAttributes } from 'react'
import { cx } from './cx'

/** Rounded "game tile" surface. */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx('rounded-2xl border border-line bg-paper p-5 shadow-tile', className)}
      {...rest}
    />
  )
}
