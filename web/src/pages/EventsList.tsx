import { CalendarBlank, Plus, UsersThree, WarningCircle } from '@phosphor-icons/react'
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
    <main className="wide">
      <header className="row">
        <h1>Upcoming events</h1>
        <Link className="button" to="/events/new">
          <Plus size={18} weight="bold" aria-hidden="true" />
          Create event
        </Link>
      </header>

      {error && (
        <p className="error">
          <WarningCircle size={18} weight="fill" aria-hidden="true" />
          {error}
        </p>
      )}

      {!events && !error && (
        <div className="skeleton list" aria-busy="true" aria-live="polite">
          <span className="bar" />
          <span className="bar" />
          <span className="bar" />
          <span className="bar" />
        </div>
      )}

      {events?.length === 0 && (
        <div className="empty-state">
          <CalendarBlank size={32} aria-hidden="true" />
          <p>No upcoming events yet.</p>
          <Link className="button" to="/events/new">
            <Plus size={18} weight="bold" aria-hidden="true" />
            Create the first one
          </Link>
        </div>
      )}

      <ul className="list">
        {events?.map((e) => (
          <li key={e.id}>
            <Link to={`/events/${e.id}`} className="card">
              <SeatsBadge seatsLeft={e.seatsLeft} capacity={e.capacity} />
              <strong className="event-title">{e.title}</strong>
              <div className="stack muted" style={{ fontSize: '0.9rem' }}>
                <CalendarBlank size={16} aria-hidden="true" />
                {formatDateTime(e.startsAt)}
              </div>
              {e.waitlistCount > 0 && (
                <div className="stack muted" style={{ marginTop: 'var(--space-2)', fontSize: '0.875rem' }}>
                  <UsersThree size={16} aria-hidden="true" />
                  {e.waitlistCount} on waitlist
                </div>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}

function SeatsBadge({ seatsLeft, capacity }: { seatsLeft: number; capacity: number }) {
  if (seatsLeft <= 0) {
    return <span className="badge warning">Full</span>
  }
  return (
    <span className="badge success">
      {seatsLeft} of {capacity} left
    </span>
  )
}
