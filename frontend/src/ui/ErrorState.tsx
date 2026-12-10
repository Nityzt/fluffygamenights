import { ApiError, messageFor } from '../api/errors'
import { Button } from './Button'
import { Card } from './Card'

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const code = error instanceof ApiError ? error.code : undefined
  return (
    <Card role="alert" className="mx-auto max-w-lg border-accent/40 text-center">
      <h2 className="text-xl font-semibold">Oh no, a rules mix-up</h2>
      <p className="mt-2 text-ink-soft">{messageFor(code)}</p>
      {onRetry && (
        <div className="mt-4 flex justify-center">
          <Button variant="secondary" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}
    </Card>
  )
}
