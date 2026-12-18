import { ArrowLeft, UsersThree, WarningCircle } from '@phosphor-icons/react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../api'

export function CreateEvent() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [startsAt, setStartsAt] = useState('') // "YYYY-MM-DDTHH:mm" in the browser's local time
  const [capacity, setCapacity] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const { id } = await api.createEvent({
        title,
        // Local time from the picker -> UTC ISO string for the API (F1)
        startsAt: startsAt ? new Date(startsAt).toISOString() : '',
        capacity: Number(capacity),
      })
      navigate(`/events/${id}`)
    } catch (err) {
      setError((err as Error).message)
      setSubmitting(false)
    }
  }

  return (
    <main>
      <Link to="/" className="stack muted" style={{ fontSize: '0.9rem', marginBottom: 'var(--space-4)' }}>
        <ArrowLeft size={16} aria-hidden="true" />
        Back to events
      </Link>
      <h1 style={{ marginBottom: 'var(--space-5)' }}>
        <span className="stack">
          <UsersThree size={26} weight="duotone" aria-hidden="true" style={{ color: 'var(--color-primary)' }} />
          Create event
        </span>
      </h1>
      <form onSubmit={onSubmit} className="card">
        <label htmlFor="title">Title</label>
        <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />

        <label htmlFor="startsAt">Date and time</label>
        <input
          id="startsAt"
          type="datetime-local"
          value={startsAt}
          onChange={(e) => setStartsAt(e.target.value)}
          required
        />

        <label htmlFor="capacity">Capacity</label>
        <input
          id="capacity"
          type="number"
          min={1}
          max={1000000}
          step={1}
          value={capacity}
          onChange={(e) => setCapacity(e.target.value)}
          required
        />

        {error && (
          <p className="error">
            <WarningCircle size={18} weight="fill" aria-hidden="true" />
            {error}
          </p>
        )}

        <div className="row" style={{ marginTop: 'var(--space-2)', marginBottom: 0 }}>
          <Link to="/" className="muted">
            Cancel
          </Link>
          <button type="submit" disabled={submitting}>
            {submitting ? 'Creating…' : 'Create event'}
          </button>
        </div>
      </form>
    </main>
  )
}
