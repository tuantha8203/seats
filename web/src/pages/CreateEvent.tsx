import { UsersRound } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { api } from '../api'
import { BackLink } from '../components/BackLink'
import { ErrorMessage } from '../components/ErrorMessage'

export function CreateEvent() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [startsAt, setStartsAt] = useState('') // "YYYY-MM-DDTHH:mm" in the browser's local time
  const [capacity, setCapacity] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(e: SubmitEvent) {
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
      await navigate(`/events/${id}`)
    } catch (err) {
      setError((err as Error).message)
      setSubmitting(false)
    }
  }

  return (
    <main>
      <BackLink className="page-top" />
      <h1 className="form-title">
        <span className="stack">
          <UsersRound size={26} aria-hidden="true" />
          Create event
        </span>
      </h1>
      <form onSubmit={onSubmit} className="card">
        <label htmlFor="title">Title</label>
        <input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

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

        {error && <ErrorMessage>{error}</ErrorMessage>}

        <div className="row form-actions">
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
