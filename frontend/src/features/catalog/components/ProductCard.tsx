import { Link } from 'react-router'
import { formatCents } from '../../../lib/money'
import { Badge, Button, cx } from '../../../ui'
import { useAddToCart } from '../../cart/useAddToCart'
import type { Product } from '../api'
import { productBadges } from '../badges'
import { playersAndTime } from '../format'
import { ProductImage } from './ProductImage'

function CartPlusIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M3 4h2l2.4 11h10.2L20 7h-5" />
      <path d="M10 4v6M7 7h6" />
      <circle cx="9" cy="19.5" r="1.3" />
      <circle cx="17" cy="19.5" r="1.3" />
    </svg>
  )
}

/**
 * A catalogue tile. The whole card opens the product (the title link is stretched over it);
 * the Add to cart button sits above that link so it can add one copy without leaving the list.
 */
export function ProductCard({
  product,
  bestsellerIds,
}: {
  product: Product
  bestsellerIds: ReadonlySet<number>
}) {
  const badges = productBadges(product, bestsellerIds)
  const addToCart = useAddToCart()
  const soldOut = product.stock === 0
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-paper shadow-tile transition duration-200 hover:border-primary/40 hover:shadow-lift motion-safe:hover:-translate-y-1 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-primary">
      <div className="overflow-hidden">
        <ProductImage
          src={product.imageUrl}
          alt=""
          className="transition-transform duration-300 motion-safe:group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col gap-1 p-4">
        <h3 className="text-lg font-semibold leading-snug">
          <Link
            to={`/products/${product.id}`}
            className="transition-colors after:absolute after:inset-0 after:content-[''] focus-visible:outline-none group-hover:text-primary"
          >
            {product.name}
          </Link>
        </h3>
        <p className="text-sm text-ink-soft">{product.brand}</p>
        <p className="text-sm text-ink-soft">{playersAndTime(product)}</p>
        {badges.length > 0 && (
          <span className="flex flex-wrap gap-1 pt-1">
            {badges.map((b) => (
              <Badge key={b.label} variant={b.variant}>
                {b.label}
              </Badge>
            ))}
          </span>
        )}
        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <span className="text-lg font-bold">{formatCents(product.priceCents)}</span>
          <Button
            size="sm"
            variant="secondary"
            disabled={soldOut}
            loading={addToCart.isPending}
            aria-label={soldOut ? `${product.name} is sold out` : `Add ${product.name} to cart`}
            onClick={() => addToCart.mutate({ productId: product.id, qty: 1, name: product.name })}
            className={cx(
              'relative z-10 shrink-0 whitespace-nowrap',
              // "!" so the teal also wins over the secondary style's own hover background.
              !soldOut &&
                'group-hover:border-primary! group-hover:bg-primary! group-hover:text-white! motion-safe:active:scale-95',
            )}
          >
            {soldOut ? (
              'Sold out'
            ) : (
              <>
                {!addToCart.isPending && <CartPlusIcon />}
                Add
              </>
            )}
          </Button>
        </div>
      </div>
    </article>
  )
}
