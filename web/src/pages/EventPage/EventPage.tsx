import { Hourglass, Users } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { api, ApiError, type EventDetail, type SignupResult } from '../../api'
import { BackLink } from '../../components/BackLink'
import { Badge } from '../../components/Badge'
import { ErrorMessage } from '../../components/ErrorMessage'
import { EventDate } from '../../components/EventDate'
import { Skeleton } from '../../components/Skeleton'
import { PeopleList } from './PeopleList'
import { SignupDone } from './SignupDone'
import { SignupForm } from './SignupForm'

export function EventPage() {
  const { id = '' } = useParams()
  const [event, setEvent] = useState<EventDetail | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [result, setResult] = useState<SignupResult | null>(null)

  const load = useCallback(() => api.getEvent(id).then(setEvent), [id])

  useEffect(() => {
    load().catch((e: Error) =>
      setLoadError(
        e instanceof ApiError && e.status === 404
          ? 'Event not found.'
          : e.message,
      ),
    )
  }, [load])

  function onSignedUp(r: SignupResult) {
    setResult(r)
    // Refresh counts and lists. A failure is ignored on purpose: an error page here
    // would hide the private link, which is shown only once.
    load().catch(() => {})
  }

  if (loadError) {
    return (
      <main>
        <ErrorMessage>{loadError}</ErrorMessage>
        <BackLink />
      </main>
    )
  }
  if (!event) {
    return (
      <main>
        <Skeleton bars={2} className="event-skeleton" />
      </main>
    )
  }

  return (
    <main>
      <BackLink className="page-top" />

      <div className="row align-start">
        <h1>{event.title}</h1>
        <EventStatusBadge event={event} />
      </div>

      <EventDate iso={event.startsAt} large />
      <SeatMeter event={event} />

      <div className="section-gap">
        {result ? (
          <SignupDone result={result} onAnother={() => setResult(null)} />
        ) : (
          !event.isPast && <SignupForm eventId={event.id} onDone={onSignedUp} />
        )}
      </div>

      <PeopleList
        icon={<Users size={18} aria-hidden="true" />}
        title="Attendees"
        emptyText="No one yet."
        people={event.attendees.map((a, i) => ({
          name: a.name,
          position: i + 1,
        }))}
      />
      <PeopleList
        icon={<Hourglass size={18} aria-hidden="true" />}
        title="Waitlist"
        emptyText="Empty."
        people={event.waitlist}
      />
    </main>
  )
}

function isFull(event: EventDetail) {
  return !event.isPast && event.seatsLeft <= 0
}

function EventStatusBadge({ event }: Readonly<{ event: EventDetail }>) {
  if (event.isPast) return <Badge variant="neutral">Past event</Badge>
  if (isFull(event)) return <Badge variant="warning">Full</Badge>
  return <Badge variant="success">Open</Badge>
}

function SeatMeter({ event }: Readonly<{ event: EventDetail }>) {
  const { capacity, seatsLeft } = event
  const fillPct =
    capacity > 0
      ? Math.min(100, Math.round(((capacity - seatsLeft) / capacity) * 100))
      : 0

  return (
    <>
      <div className={`meter${isFull(event) ? ' full' : ''}`}>
        <span style={{ width: `${fillPct}%` }} />
      </div>
      <p className="meter-label muted">{seatsText(event)}</p>
    </>
  )
}

function seatsText({ isPast, seatsLeft, capacity }: EventDetail) {
  if (isPast) return 'This event has already started.'
  if (seatsLeft > 0) return `${seatsLeft} of ${capacity} seats left`
  return `Full (${capacity} seats) · new signups join the waitlist`
}
