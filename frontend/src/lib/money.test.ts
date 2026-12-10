import { formatCents } from './money'

describe('formatCents', () => {
  it('formats cents as CAD', () => {
    expect(formatCents(5499)).toBe('$54.99')
    expect(formatCents(0)).toBe('$0.00')
    expect(formatCents(5)).toBe('$0.05')
  })
  it('adds thousands separators', () => {
    expect(formatCents(123456789)).toBe('$1,234,567.89')
  })
})
