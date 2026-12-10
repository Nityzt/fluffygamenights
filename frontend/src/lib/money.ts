const cad = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' })

/** Format integer cents as Canadian dollars, e.g. 5499 -> "$54.99". */
export function formatCents(cents: number): string {
  return cad.format(cents / 100)
}
