import type { HTMLAttributes } from 'react'
import { cx } from './cx'

export type BadgeVariant = 'neutral' | 'warning' | 'danger' | 'success' | 'highlight'

const variants: Record<BadgeVariant, string> = {
  neutral: 'bg-cream-dark text-ink-soft',
  warning: 'bg-accent-soft text-accent-dark', // e.g. "Almost gone"
  danger: 'bg-accent text-white',
  success: 'bg-success-soft text-success',
  highlight: 'bg-meeple text-ink',
}

export function Badge({
  variant = 'neutral',
  className,
  ...rest
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
        variants[variant],
        className,
      )}
      {...rest}
    />
  )
}
