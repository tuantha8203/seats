import {
  ArrowLeft,
  CalendarBlank,
  Check,
  CheckCircle,
  Copy,
  HourglassMedium,
  Users,
  UsersThree,
  WarningCircle,
} from '@phosphor-icons/react'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { api, ApiError, type EventDetail, type SignupResult } from '../api'
import { formatDateTime } from '../format'

export function EventPage() {
  const { id = '' } = useParams()
  const [event, setEvent] = useState<EventDetail | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [result, setResult] = useState<SignupResult | null>(null)

  const load = useCallback(() => {
    api.getEvent(id).then(setEvent, (e: Error) =>
      setLoadError(e instanceof ApiError && e.status === 404 ? 'Event not found.' : e.message),
    )
  }, [id])

  useEffect(load, [load])

  if (loadError) {
    return (
      <main>
        <p className="error">
          <WarningCircle size={18} weight="fill" aria-hidden="true" />
          {loadError}
        </p>
        <Link to="/" className="stack muted">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to events
        </Link>
      </main>
    )
  }
  if (!event) {
    return (
      <main>
        <div className="skeleton" aria-busy="true" aria-live="polite">
          <span className="bar" style={{ height: 120 }} />
          <span className="bar" style={{ height: 180 }} />
        </div>
      </main>
    )
  }

  const full = !event.isPast && event.seatsLeft <= 0
  const fillPct = event.capacity > 0 ? Math.min(100, Math.round(((event.capacity - event.seatsLeft) / event.capacity) * 100)) : 0

  return (
    <main>
      <Link to="/" className="stack muted" style={{ fontSize: '0.9rem', marginBottom: 'var(--space-4)' }}>
        <ArrowLeft size={16} aria-hidden="true" />
        Back to events
      </Link>

      <div className="row" style={{ alignItems: 'flex-start' }}>
        <h1>{event.title}</h1>
        {event.isPast ? (
          <span className="badge neutral">Past event</span>
        ) : full ? (
          <span className="badge warning">Full</span>
        ) : (
          <span className="badge success">Open</span>
        )}
      </div>

      <div className="stack muted" style={{ fontSize: '0.925rem', marginBottom: 'var(--space-4)' }}>
        <CalendarBlank size={17} aria-hidden="true" />
        {formatDateTime(event.startsAt)}
      </div>

      <div className={`meter${full ? ' full' : ''}`} role="presentation">
        <span style={{ width: `${fillPct}%` }} />
      </div>
      <p className="muted" style={{ fontSize: '0.9rem' }}>
        {event.isPast
          ? 'This event has already started.'
          : event.seatsLeft > 0
            ? `${event.seatsLeft} of ${event.capacity} seats left`
            : `Full (${event.capacity} seats) · new signups join the waitlist`}
      </p>

      <div className="section-gap">
        {result ? (
          <SignupDone result={result} onAnother={() => setResult(null)} />
        ) : (
          !event.isPast && (
            <SignupForm
              eventId={event.id}
              onDone={(r) => {
                setResult(r)
                load() // refresh counts and lists
              }}
            />
          )
        )}
      </div>

      <section className="card section-gap">
        <h2 className="stack">
          <Users size={18} aria-hidden="true" />
          Attendees ({event.attendees.length})
        </h2>
        {event.attendees.length === 0 ? (
          <p className="muted">No one yet.</p>
        ) : (
          <ol className="attendee-list">
            {event.attendees.map((a, i) => (
              <li key={i}>
                <span className="index">{i + 1}</span>
                {a.name}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="card section-gap">
        <h2 className="stack">
          <HourglassMedium size={18} aria-hidden="true" />
          Waitlist ({event.waitlist.length})
        </h2>
        {event.waitlist.length === 0 ? (
          <p className="muted">Empty.</p>
        ) : (
          <ol className="attendee-list">
            {event.waitlist.map((w) => (
              <li key={w.position}>
                <span className="index">{w.position}</span>
                {w.name}
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  )
}

function SignupForm({ eventId, onDone }: { eventId: number; onDone: (r: SignupResult) => void }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      onDone(await api.signUp(eventId, { name, email }))
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === 'ALREADY_SIGNED_UP'
          ? 'This email is already signed up for this event.'
          : (err as Error).message,
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="card">
      <h2 className="stack">
        <UsersThree size={18} aria-hidden="true" />
        Sign up
      </h2>
      <label htmlFor="signup-name">Name</label>
      <input id="signup-name" value={name} onChange={(e) => setName(e.target.value)} required />

      <label htmlFor="signup-email">Email</label>
      <input id="signup-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />

      {error && (
        <p className="error">
          <WarningCircle size={18} weight="fill" aria-hidden="true" />
          {error}
        </p>
      )}
      <button type="submit" disabled={submitting}>
        {submitting ? 'Signing up…' : 'Sign up'}
      </button>
    </form>
  )
}

function SignupDone({ result, onAnother }: { result: SignupResult; onAnother: () => void }) {
  // Token goes in the URL fragment: it is never sent to the server in a request line (A2)
  const link = `${window.location.origin}/my-signup#${result.token}`
  const inputRef = useRef<HTMLInputElement>(null)
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
    } catch {
      inputRef.current?.select() // clipboard blocked: let the user copy by hand
    }
  }

  return (
    <section className="card notice">
      <h2 className="stack">
        <CheckCircle size={20} weight="fill" aria-hidden="true" style={{ color: 'var(--color-success)' }} />
        {result.status === 'confirmed' ? "You're confirmed!" : `You're on the waitlist, position ${result.position}`}
      </h2>
      <p>
        <strong>Save this private link.</strong> It is the only way to check or cancel your spot, and it will not be
        shown again.
      </p>
      <div className="link-copy">
        <input ref={inputRef} readOnly value={link} onFocus={(e) => e.target.select()} />
        <button type="button" onClick={copy} className={copied ? 'secondary' : undefined}>
          {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </div>
      <button type="button" className="secondary" onClick={onAnother}>
        Sign up someone else
      </button>
    </section>
  )
}
