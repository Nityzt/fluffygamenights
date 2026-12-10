import type { BadgeVariant } from '../../ui'
import type { Product } from './api'

export interface ProductBadge {
  label: string
  variant: BadgeVariant
}

export function productBadges(
  product: Pick<Product, 'id' | 'stock' | 'lowStockThreshold'>,
  bestsellerIds: ReadonlySet<number>,
): ProductBadge[] {
  const badges: ProductBadge[] = []
  if (product.stock === 0) badges.push({ label: 'Out of stock', variant: 'danger' })
  else if (product.stock <= product.lowStockThreshold)
    badges.push({ label: 'Almost gone', variant: 'warning' })
  if (bestsellerIds.has(product.id)) badges.push({ label: 'Bestseller', variant: 'highlight' })
  return badges
}
