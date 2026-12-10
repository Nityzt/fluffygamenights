import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError } from '../../../api/errors'
import { NotFoundPage } from '../../../app/NotFoundPage'
import { formatCents } from '../../../lib/money'
import { useDocumentTitle } from '../../../lib/useDocumentTitle'
import { Badge, Button, ErrorState, Skeleton } from '../../../ui'
import { useAddToCart } from '../../cart/useAddToCart'
import { useBestsellers, useCategories, useProduct, type Product } from '../api'
import { productBadges } from '../badges'
import { playersLabel } from '../format'
import { ProductImage } from '../components/ProductImage'
import { Stepper } from '../components/Stepper'
import { BestAtNSlot, ReviewsSlot, WishlistHeartSlot } from '../slots'

function Breadcrumb({ product }: { product: Product }) {
  const categories = useCategories()
  const categoryName = categories.data?.find((c) => c.slug === product.category)?.name
  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink-soft">
      <ol className="flex flex-wrap items-center gap-2">
        <li>
          <Link to="/catalog" className="hover:underline">
            Catalog
          </Link>
        </li>
        <li aria-hidden>›</li>
        <li>
          <Link
            to={`/catalog?category=${encodeURIComponent(product.category)}`}
            className="hover:underline"
          >
            {categoryName ?? product.category}
          </Link>
        </li>
        <li aria-hidden>›</li>
        <li aria-current="page" className="font-semibold text-ink">
          {product.name}
        </li>
      </ol>
    </nav>
  )
}

function Complexity({ value }: { value: number }) {
  return (
    <span role="img" aria-label={`Complexity ${value} of 5`} className="inline-flex gap-1">
      {Array.from({ length: 5 }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className={`size-3 rounded-full ${i < value ? 'bg-primary' : 'bg-line'}`}
        />
      ))}
    </span>
  )
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-ink-soft">{label}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  )
}

function StockLine({ product }: { product: Product }) {
  const { stock, lowStockThreshold } = product
  if (stock === 0) return <p className="font-semibold text-accent-dark">Out of stock</p>
  if (stock <= lowStockThreshold)
    return <p className="font-semibold text-accent-dark">Only {stock} left</p>
  return <p className="font-semibold text-success">{stock} left</p>
}

function PurchaseControls({ product }: { product: Product }) {
  const [qty, setQty] = useState(1)
  const addToCart = useAddToCart()
  const soldOut = product.stock === 0
  // Derived, so a stock decrease (refetch) can never leave a stale over-limit quantity.
  const quantity = Math.min(qty, Math.max(product.stock, 1))
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Stepper value={quantity} onChange={setQty} max={product.stock} disabled={soldOut} />
      <Button
        size="lg"
        disabled={soldOut}
        loading={addToCart.isPending}
        onClick={() =>
          addToCart.mutate({ productId: product.id, qty: quantity, name: product.name })
        }
      >
        Add to cart
      </Button>
    </div>
  )
}

function ProductDetails({ product }: { product: Product }) {
  const bestsellers = useBestsellers(8)
  const badges = productBadges(product, new Set(bestsellers.data?.map((p) => p.id)))
  return (
    <>
      <Breadcrumb product={product} />
      <div className="grid gap-8 md:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-line bg-paper shadow-tile">
          <ProductImage src={product.imageUrl} alt={product.name} loading="eager" />
        </div>
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-3xl font-bold sm:text-4xl">{product.name}</h1>
            <WishlistHeartSlot product={product} />
          </div>
          <p className="text-ink-soft">
            by {product.brand} · {product.category}
          </p>
          {product.mechanics.length > 0 && (
            <ul aria-label="Mechanics" className="flex flex-wrap gap-2">
              {product.mechanics.map((m) => (
                <li key={m}>
                  <Badge>{m}</Badge>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-3xl font-bold">{formatCents(product.priceCents)}</p>
            {badges.map((b) => (
              <Badge key={b.label} variant={b.variant}>
                {b.label}
              </Badge>
            ))}
          </div>
          <StockLine product={product} />
          <dl className="flex flex-wrap gap-x-8 gap-y-3 rounded-2xl bg-cream-dark px-5 py-4">
            <Fact label="Players">{playersLabel(product.minPlayers, product.maxPlayers)}</Fact>
            <Fact label="Play time">{product.playMinutes} min</Fact>
            <Fact label="Age">{product.minAge}+</Fact>
            <Fact label="Complexity">
              <Complexity value={product.complexity} />
            </Fact>
          </dl>
          <BestAtNSlot product={product} />
          <PurchaseControls product={product} />
          <p className="leading-relaxed">{product.description}</p>
          {product.rulesSummary && (
            <details className="rounded-2xl border border-line bg-paper px-5 py-3">
              <summary className="cursor-pointer font-semibold">Rules preview</summary>
              <p className="mt-2 leading-relaxed text-ink-soft">{product.rulesSummary}</p>
            </details>
          )}
        </div>
      </div>
      <ReviewsSlot product={product} />
    </>
  )
}

function ProductSkeleton() {
  return (
    <div role="status" aria-label="Loading game" className="grid gap-8 md:grid-cols-2">
      <Skeleton className="aspect-square w-full" />
      <div className="space-y-4">
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-9 w-1/3" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-12 w-2/3" />
        <Skeleton className="h-24 w-full" />
      </div>
    </div>
  )
}

export function ProductPage() {
  const id = Number(useParams().id)
  const { data, isPending, error, refetch } = useProduct(id)
  useDocumentTitle(data?.name)

  if (!Number.isInteger(id)) return <NotFoundPage />
  if (error) {
    if (error instanceof ApiError && error.code === 'NOT_FOUND') return <NotFoundPage />
    return <ErrorState error={error} onRetry={() => refetch()} />
  }
  if (isPending) return <ProductSkeleton />
  return <ProductDetails product={data} />
}
