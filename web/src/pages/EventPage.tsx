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
        <p className="error">{loadError}</p>
        <Link to="/">Back to events</Link>
      </main>
    )
  }
  if (!event) return <main>Loading…</main>

  return (
    <main>
      <h1>
        {event.title} <span className="muted">#{event.id}</span>
      </h1>
      <p className="muted">{formatDateTime(event.startsAt)}</p>
      <p>
        {event.isPast
          ? 'This event has already started.'
          : event.seatsLeft > 0
            ? `${event.seatsLeft} of ${event.capacity} seats left`
            : `Full (${event.capacity} seats) · new signups join the waitlist`}
      </p>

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

      <section className="card" style={{ marginTop: 16 }}>
        <h2>Attendees ({event.attendees.length})</h2>
        {event.attendees.length === 0 ? (
          <p className="muted">No one yet.</p>
        ) : (
          <ol>
            {event.attendees.map((a, i) => (
              <li key={i}>{a.name}</li>
            ))}
          </ol>
        )}
      </section>

      <section className="card" style={{ marginTop: 16 }}>
        <h2>Waitlist ({event.waitlist.length})</h2>
        {event.waitlist.length === 0 ? (
          <p className="muted">Empty.</p>
        ) : (
          <ol>
            {event.waitlist.map((w) => (
              <li key={w.position}>{w.name}</li>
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
      <h2>Sign up</h2>
      <label>
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      <label>
        Email
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </label>
      {error && <p className="error">{error}</p>}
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
      <h2>
        {result.status === 'confirmed' ? "You're confirmed!" : `You're on the waitlist, position ${result.position}`}
      </h2>
      <p>
        <strong>Save this private link.</strong> It is the only way to check or cancel your spot, and it will not be
        shown again.
      </p>
      <div className="row">
        <input ref={inputRef} readOnly value={link} onFocus={(e) => e.target.select()} style={{ flex: 1 }} />
        <button type="button" onClick={copy}>
          {copied ? 'Copied' : 'Copy link'}
        </button>
      </div>
      <button type="button" className="secondary" onClick={onAnother}>
        Sign up someone else
      </button>
    </section>
  )
}
