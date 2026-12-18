import { ArrowLeft, Frown } from 'lucide-react'
import { Link } from 'react-router'

export function NotFound() {
  return (
    <main className="center-page">
      <Frown size={48} aria-hidden="true" />
      <h1>Page not found</h1>
      <p className="muted">The page you're looking for doesn't exist.</p>
      <Link to="/" className="button">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to events
      </Link>
    </main>
  )
}
