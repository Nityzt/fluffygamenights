import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { ApiError, messageForError } from '../../api/errors'
import { undoAdd, UNDO_MS, useAddCartItem } from './api'

interface AddToCartInput {
  productId: number
  qty: number
  /** Used only for the confirmation toast. */
  name: string
}

/**
 * Add to the guest or signed-in cart (creating a guest cart first when needed), with a
 * toast that can undo the add for a few seconds.
 */
export function useAddToCart() {
  const add = useAddCartItem()
  const queryClient = useQueryClient()
  return {
    ...add,
    mutate: ({ productId, qty, name }: AddToCartInput) =>
      add.mutate(
        { productId, qty },
        {
          onSuccess: () =>
            toast.success(`Added ${qty} × ${name} to cart`, {
              duration: UNDO_MS,
              action: {
                label: 'Undo',
                onClick: () =>
                  undoAdd(queryClient, productId, qty).then(
                    () => toast(`Took ${qty} × ${name} back out of your cart`),
                    (error) => toast.error(messageForError(error)),
                  ),
              },
            }),
          onError: (error) => {
            const available = error instanceof ApiError ? error.details[0]?.available : undefined
            toast.error(
              error instanceof ApiError &&
                error.code === 'INSUFFICIENT_STOCK' &&
                available !== undefined
                ? `Only ${available} available in total (including what is already in your cart)`
                : messageForError(error),
            )
          },
        },
      ),
  }
}
