import { useId } from 'react'

export interface StepperProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max: number
  disabled?: boolean
  label?: string
}

const btn =
  'grid size-10 place-items-center rounded-xl border border-line bg-paper text-lg font-semibold hover:bg-cream-dark disabled:cursor-not-allowed disabled:opacity-50'

/** Quantity picker: − / number input / +, clamped to [min, max]. */
export function Stepper({
  value,
  onChange,
  min = 1,
  max,
  disabled,
  label = 'Quantity',
}: StepperProps) {
  const id = useId()
  const clamp = (n: number) => Math.min(Math.max(n, min), Math.max(max, min))
  return (
    <div className="inline-flex items-center gap-2" role="group" aria-labelledby={id}>
      <span id={id} className="sr-only">
        {label}
      </span>
      <button
        type="button"
        aria-label="Decrease quantity"
        className={btn}
        disabled={disabled || value <= min}
        onClick={() => onChange(clamp(value - 1))}
      >
        <span aria-hidden>−</span>
      </button>
      <input
        type="number"
        inputMode="numeric"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        onChange={(e) => {
          const n = e.target.valueAsNumber
          if (Number.isFinite(n)) onChange(clamp(Math.trunc(n)))
        }}
        className="h-10 w-16 rounded-xl border border-line bg-paper text-center text-base"
      />
      <button
        type="button"
        aria-label="Increase quantity"
        className={btn}
        disabled={disabled || value >= max}
        onClick={() => onChange(clamp(value + 1))}
      >
        <span aria-hidden>+</span>
      </button>
    </div>
  )
}
