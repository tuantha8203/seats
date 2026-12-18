import { ArrowLeft, SmileyXEyes } from '@phosphor-icons/react'
import { Link } from 'react-router'

export function NotFound() {
  return (
    <main className="center-page">
      <SmileyXEyes size={48} aria-hidden="true" />
      <h1 style={{ marginBottom: 'var(--space-2)' }}>Page not found</h1>
      <p className="muted" style={{ marginBottom: 'var(--space-4)' }}>
        The page you're looking for doesn't exist.
      </p>
      <Link to="/" className="button">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to events
      </Link>
    </main>
  )
}
