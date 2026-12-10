import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiUrl, authHeaders } from '../../api/client'
import { ApiError, messageForError } from '../../api/errors'

interface AddToCartInput {
  productId: number
  qty: number
  /** Used only for the confirmation toast. */
  name: string
}

// TODO: replace with the real typed cart client/hooks in fe/cart once /cart/items is in the contract.
async function postCartItem({ productId, qty }: AddToCartInput) {
  let response: Response
  try {
    response = await fetch(apiUrl('/cart/items'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ productId, qty }),
    })
  } catch (e) {
    throw new ApiError(0, 'NETWORK', e instanceof Error ? e.message : 'Network error')
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { code?: string; message?: string }
    throw new ApiError(response.status, body.code ?? 'UNKNOWN', body.message ?? response.statusText)
  }
}

export function useAddToCart() {
  return useMutation({
    mutationFn: postCartItem,
    onSuccess: (_data, { qty, name }) => {
      toast.success(`Added ${qty} × ${name} to cart`)
    },
    onError: (error) => {
      toast.error(messageForError(error))
    },
  })
}
