import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router'

export function BackLink({ className = '' }: Readonly<{ className?: string }>) {
  return (
    <Link to="/" className={`back-link stack muted ${className}`.trim()}>
      <ArrowLeft size={16} aria-hidden="true" />
      Back to events
    </Link>
  )
}
