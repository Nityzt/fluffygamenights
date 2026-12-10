import { Link } from 'react-router'
import { formatCents } from '../../../lib/money'
import { Badge } from '../../../ui'
import type { Product } from '../api'
import { productBadges } from '../badges'
import { playersAndTime } from '../format'
import { ProductImage } from './ProductImage'

export function ProductCard({
  product,
  bestsellerIds,
}: {
  product: Product
  bestsellerIds: ReadonlySet<number>
}) {
  const badges = productBadges(product, bestsellerIds)
  const href = `/products/${product.id}`
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-paper shadow-tile">
      <Link to={href} className="block overflow-hidden">
        <ProductImage
          src={product.imageUrl}
          alt={product.name}
          className="transition-transform hover:scale-105"
        />
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <h3 className="text-lg font-semibold leading-snug">
          <Link to={href} className="hover:text-primary hover:underline">
            {product.name}
          </Link>
        </h3>
        <p className="text-sm text-ink-soft">{product.brand}</p>
        <p className="text-sm text-ink-soft">{playersAndTime(product)}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
          <span className="text-lg font-bold">{formatCents(product.priceCents)}</span>
          {badges.length > 0 && (
            <span className="flex flex-wrap gap-1">
              {badges.map((b) => (
                <Badge key={b.label} variant={b.variant}>
                  {b.label}
                </Badge>
              ))}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
