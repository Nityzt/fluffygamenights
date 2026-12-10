import { productBadges } from './badges'

const base = { id: 1, stock: 20, lowStockThreshold: 5 }
const none = new Set<number>()

describe('productBadges', () => {
  it('has no badges for a healthy, ordinary product', () => {
    expect(productBadges(base, none)).toEqual([])
  })
  it('flags out of stock', () => {
    expect(productBadges({ ...base, stock: 0 }, none)).toEqual([
      { label: 'Out of stock', variant: 'danger' },
    ])
  })
  it('flags almost gone up to and including the threshold', () => {
    expect(productBadges({ ...base, stock: 5 }, none)).toEqual([
      { label: 'Almost gone', variant: 'warning' },
    ])
    expect(productBadges({ ...base, stock: 6 }, none)).toEqual([])
  })
  it('flags bestsellers', () => {
    expect(productBadges(base, new Set([1]))).toEqual([
      { label: 'Bestseller', variant: 'highlight' },
    ])
  })
  it('combines stock and bestseller badges', () => {
    const labels = productBadges({ ...base, stock: 2 }, new Set([1])).map((b) => b.label)
    expect(labels).toEqual(['Almost gone', 'Bestseller'])
  })
})
