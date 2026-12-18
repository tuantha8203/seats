import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api, type EventSummary } from '../api'
import { formatDateTime } from '../format'

export function EventsList() {
  const [events, setEvents] = useState<EventSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api.listEvents().then(setEvents, (e: Error) => setError(e.message))
  }, [])

  return (
    <main>
      <header className="row">
        <h1>Upcoming events</h1>
        <Link className="button" to="/events/new">
          Create event
        </Link>
      </header>

      {error && <p className="error">{error}</p>}
      {!events && !error && <p>Loading…</p>}
      {events?.length === 0 && <p>No upcoming events yet.</p>}

      <ul className="list">
        {events?.map((e) => (
          <li key={e.id} className="card">
            <Link to={`/events/${e.id}`}>
              <strong>{e.title}</strong> <span className="muted">#{e.id}</span>
            </Link>
            <div className="muted">{formatDateTime(e.startsAt)}</div>
            <div>
              {e.seatsLeft > 0 ? `${e.seatsLeft} of ${e.capacity} seats left` : 'Full'}
              {e.waitlistCount > 0 && ` · ${e.waitlistCount} on waitlist`}
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}
