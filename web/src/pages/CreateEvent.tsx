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
      <h1>Create event</h1>
      <form onSubmit={onSubmit} className="card" style={{ marginTop: 16 }}>
        <label>
          Title
          <input value={title} onChange={(e) => setTitle(e.target.value)} required />
        </label>
        <label>
          Date and time
          <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required />
        </label>
        <label>
          Capacity
          <input
            type="number"
            min={1}
            max={1000000}
            step={1}
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            required
          />
        </label>
        {error && <p className="error">{error}</p>}
        <div className="row">
          <Link to="/">Cancel</Link>
          <button type="submit" disabled={submitting}>
            {submitting ? 'Creating…' : 'Create event'}
          </button>
        </div>
      </form>
    </main>
  )
}
