import { ArrowLeft, CalendarBlank, CheckCircle, HourglassMedium, WarningCircle, XCircle } from '@phosphor-icons/react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { api, ApiError, type MySignup as Signup } from '../api'
import { formatDateTime } from '../format'

export function MySignup() {
  // /my-signup#<token>: the fragment is never sent to the server (A2).
  // Keyed by the hash so pasting another link in the same tab starts fresh.
  const { hash } = useLocation()
  return <SignupView key={hash} token={hash.slice(1)} />
}

function SignupView({ token }: { token: string }) {
  const [signup, setSignup] = useState<Signup | null>(null)
  const [error, setError] = useState<string | null>(token ? null : 'This link is missing its code.')
  const [confirming, setConfirming] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  const load = useCallback(() => {
    if (!token) return
    api.lookupSignup(token).then(setSignup, (e: Error) =>
      setError(e instanceof ApiError && e.status === 404 ? 'This link is not valid.' : e.message),
    )
  }, [token])

  useEffect(load, [load])

  async function cancel() {
    setCancelling(true)
    setError(null)
    try {
      await api.cancelSignup(token)
      setConfirming(false)
      load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setCancelling(false)
    }
  }

  if (!signup) {
    return (
      <main>
        <h1 style={{ marginBottom: 'var(--space-4)' }}>My signup</h1>
        {error ? (
          <p className="error">
            <WarningCircle size={18} weight="fill" aria-hidden="true" />
            {error}
          </p>
        ) : (
          <div className="skeleton" aria-busy="true" aria-live="polite">
            <span className="bar" />
          </div>
        )}
        <Link to="/" className="stack muted">
          <ArrowLeft size={16} aria-hidden="true" />
          Back to events
        </Link>
      </main>
    )
  }

  const { event } = signup
  const canCancel = signup.status !== 'cancelled' && !event.isPast

  return (
    <main>
      <h1 style={{ marginBottom: 'var(--space-4)' }}>My signup</h1>
      <section className="card">
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div>
            <Link to={`/events/${event.id}`}>
              <strong>{event.title}</strong>
            </Link>
            <div className="stack muted" style={{ fontSize: '0.9rem', marginTop: 'var(--space-1)' }}>
              <CalendarBlank size={16} aria-hidden="true" />
              {formatDateTime(event.startsAt)}
            </div>
          </div>
          <StatusBadge signup={signup} />
        </div>

        <p style={{ marginTop: 'var(--space-4)' }}>
          {signup.name}
          {signup.status === 'waitlisted' && (
            <span className="muted"> &middot; position {signup.position}</span>
          )}
        </p>

        {event.isPast && signup.status !== 'cancelled' && (
          <p className="muted">This event has started, so this signup can no longer be changed.</p>
        )}

        {error && (
          <p className="error">
            <WarningCircle size={18} weight="fill" aria-hidden="true" />
            {error}
          </p>
        )}

        {canCancel &&
          (confirming ? (
            <div className="confirm-bar">
              <span>Cancel your spot? This cannot be undone.</span>
              <div className="actions">
                <button type="button" className="danger" onClick={cancel} disabled={cancelling}>
                  {cancelling ? 'Cancelling…' : 'Yes, cancel'}
                </button>
                <button type="button" className="secondary" onClick={() => setConfirming(false)}>
                  Keep my spot
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="secondary section-gap" onClick={() => setConfirming(true)}>
              Cancel my spot
            </button>
          ))}
      </section>
    </main>
  )
}

function StatusBadge({ signup }: { signup: Signup }) {
  if (signup.status === 'confirmed') {
    return (
      <span className="badge success">
        <CheckCircle size={14} weight="fill" aria-hidden="true" />
        Confirmed
      </span>
    )
  }
  if (signup.status === 'waitlisted') {
    return (
      <span className="badge warning">
        <HourglassMedium size={14} weight="fill" aria-hidden="true" />
        Waitlisted
      </span>
    )
  }
  return (
    <span className="badge neutral">
      <XCircle size={14} weight="fill" aria-hidden="true" />
      Cancelled
    </span>
  )
}
