import { forwardRef, useId, type SelectHTMLAttributes } from 'react'
import { cx } from './cx'

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  hideLabel?: boolean
}

/** Native <select> with theme styling; pass <option> children. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hideLabel, className, id, children, ...rest },
  ref,
) {
  const autoId = useId()
  const selectId = id ?? autoId
  return (
    <div className={className}>
      <label
        htmlFor={selectId}
        className={cx('mb-1 block text-sm font-medium', hideLabel && 'sr-only')}
      >
        {label}
      </label>
      <select
        ref={ref}
        id={selectId}
        className="h-10 w-full rounded-xl border border-line bg-paper px-3 text-base"
        {...rest}
      >
        {children}
      </select>
    </div>
  )
})
