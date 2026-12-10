import type { HTMLAttributes } from 'react'
import { cx } from './cx'

export function Skeleton({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden
      className={cx('animate-pulse rounded-xl bg-cream-dark', className)}
      {...rest}
    />
  )
}
