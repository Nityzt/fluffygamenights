import fixtures from '../../../contracts/fixtures/products.json'
import { bestsellers, brands, categories, getProduct, listProducts } from './db'

const inactive = fixtures.filter((p) => !p.active)

describe('mock db', () => {
  it('excludes inactive products', () => {
    const all = listProducts({ size: 48 })
    expect(all.totalItems).toBe(fixtures.length - inactive.length)
    for (const p of inactive) {
      expect(all.items.some((i) => i.id === p.id)).toBe(false)
      expect(getProduct(p.id)).toBeUndefined()
    }
  })

  it('sorts by price ascending with id tie-break', () => {
    const { items } = listProducts({ sort: 'price_asc', size: 48 })
    for (let i = 1; i < items.length; i++) {
      const [a, b] = [items[i - 1], items[i]]
      expect(a.priceCents < b.priceCents || (a.priceCents === b.priceCents && a.id < b.id)).toBe(
        true,
      )
    }
  })

  it('filters by category slug', () => {
    const { items } = listProducts({ category: 'family', size: 48 })
    expect(items.length).toBeGreaterThan(0)
    expect(items.every((p) => p.category === 'family')).toBe(true)
  })

  it('pages with 0-based index and correct totals', () => {
    const total = listProducts({ size: 48 }).totalItems
    const p0 = listProducts({ size: 10, page: 0 })
    const last = listProducts({ size: 10, page: p0.totalPages - 1 })
    expect(p0.items).toHaveLength(10)
    expect(p0.totalItems).toBe(total)
    expect(p0.totalPages).toBe(Math.ceil(total / 10))
    expect(last.items).toHaveLength(total - 10 * (p0.totalPages - 1))
    expect(listProducts({ size: 1000 }).size).toBe(48)
  })

  it('searches case-insensitively across name', () => {
    const { items } = listProducts({ q: 'CATAN' })
    expect(items.some((p) => p.name === 'Catan')).toBe(true)
  })

  it('computes categories, brands, bestsellers', () => {
    expect(categories().every((c) => c.count > 0)).toBe(true)
    const names = brands().map((b) => b.name)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
    const bs = bestsellers(3)
    expect(bs).toHaveLength(3)
    expect(bs[0].reviewCount).toBeGreaterThanOrEqual(bs[1].reviewCount)
  })
})
