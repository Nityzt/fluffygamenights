import { Link } from 'react-router'
import { buttonClasses, EmptyState } from '../ui'

export function NotFoundPage() {
  return (
    <EmptyState
      title="Page not found"
      body="That page wandered off the board."
      action={
        <Link to="/" className={buttonClasses('primary')}>
          Back home
        </Link>
      }
    />
  )
}
