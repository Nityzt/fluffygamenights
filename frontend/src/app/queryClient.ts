import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '../api/errors'

/** Retry once, but never for 4xx responses (they won't succeed on retry). */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false
  return failureCount < 1
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, retry: shouldRetry } },
  })
}

export const queryClient = createQueryClient()
