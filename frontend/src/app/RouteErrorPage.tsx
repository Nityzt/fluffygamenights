import { Link, useRouteError } from 'react-router'
import { buttonClasses, ErrorState } from '../ui'

/** Shown instead of a blank screen when a page throws while rendering or fails to load. */
export function RouteErrorPage() {
  const error = useRouteError()
  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-16 text-center">
      <ErrorState error={error} onRetry={() => window.location.reload()} />
      <Link to="/" className={buttonClasses('secondary')}>
        Back home
      </Link>
    </main>
  )
}
