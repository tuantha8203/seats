import { Calendar, Plus, UsersRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api, type EventSummary } from '../api'
import { Badge } from '../components/Badge'
import { ErrorMessage } from '../components/ErrorMessage'
import { EventDate } from '../components/EventDate'
import { Skeleton } from '../components/Skeleton'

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
          <Plus size={18} strokeWidth={2.5} aria-hidden="true" />
          Create event
        </Link>
      </header>

      {error && <ErrorMessage>{error}</ErrorMessage>}

      {!events && !error && <Skeleton bars={4} className="list" />}

      {events?.length === 0 && (
        <div className="empty-state">
          <Calendar size={32} aria-hidden="true" />
          <p>No upcoming events yet.</p>
          <Link className="button" to="/events/new">
            <Plus size={18} strokeWidth={2.5} aria-hidden="true" />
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
              <EventDate iso={e.startsAt} />
              {e.waitlistCount > 0 && (
                <div className="waitlist-count stack muted">
                  <UsersRound size={16} aria-hidden="true" />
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

function SeatsBadge({
  seatsLeft,
  capacity,
}: Readonly<{ seatsLeft: number; capacity: number }>) {
  if (seatsLeft <= 0) {
    return <Badge variant="warning">Full</Badge>
  }
  return (
    <Badge variant="success">
      {seatsLeft} of {capacity} left
    </Badge>
  )
}
