// Extension points: later features (reviews, "best at N players", wishlist) render here.
import type { Product } from './api'

export function ReviewsSlot(props: { product: Product }) {
  void props
  return null
}

export function BestAtNSlot(props: { product: Product }) {
  void props
  return null
}

export function WishlistHeartSlot(props: { product: Product }) {
  void props
  return null
}
