import { CircleCheck, CircleX, Hourglass } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { api, ApiError, type MySignup as Signup } from '../api'
import { BackLink } from '../components/BackLink'
import { Badge } from '../components/Badge'
import { ErrorMessage } from '../components/ErrorMessage'
import { EventDate } from '../components/EventDate'
import { Skeleton } from '../components/Skeleton'

export function MySignup() {
  // /my-signup#<token>: the fragment is never sent to the server (A2).
  // Keyed by the hash so pasting another link in the same tab starts fresh.
  const { hash } = useLocation()
  return <SignupView key={hash} token={hash.slice(1)} />
}

function SignupView({ token }: Readonly<{ token: string }>) {
  const [signup, setSignup] = useState<Signup | null>(null)
  const [error, setError] = useState<string | null>(
    token ? null : 'This link is missing its code.',
  )
  const [confirming, setConfirming] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  const load = useCallback(() => {
    if (!token) return
    api
      .lookupSignup(token)
      .then(setSignup, (e: Error) =>
        setError(
          e instanceof ApiError && e.status === 404
            ? 'This link is not valid.'
            : e.message,
        ),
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
        <h1 className="page-title">My signup</h1>
        {error ? <ErrorMessage>{error}</ErrorMessage> : <Skeleton />}
        <BackLink />
      </main>
    )
  }

  const { event } = signup
  const canCancel = signup.status !== 'cancelled' && !event.isPast

  return (
    <main>
      <h1 className="page-title">My signup</h1>
      <section className="card">
        <div className="row align-start">
          <div className="signup-event">
            <Link to={`/events/${event.id}`}>
              <strong>{event.title}</strong>
            </Link>
            <EventDate iso={event.startsAt} />
          </div>
          <StatusBadge signup={signup} />
        </div>

        <p className="signup-name">
          {signup.name}
          {signup.status === 'waitlisted' && (
            <span className="muted"> &middot; position {signup.position}</span>
          )}
        </p>

        {event.isPast && signup.status !== 'cancelled' && (
          <p className="muted">
            This event has started, so this signup can no longer be changed.
          </p>
        )}

        {error && <ErrorMessage>{error}</ErrorMessage>}

        {canCancel &&
          (confirming ? (
            <div className="confirm-bar">
              <span>Cancel your spot? This cannot be undone.</span>
              <div className="actions">
                <button
                  type="button"
                  className="danger"
                  onClick={cancel}
                  disabled={cancelling}
                >
                  {cancelling ? 'Cancelling…' : 'Yes, cancel'}
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setConfirming(false)}
                >
                  Keep my spot
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="secondary section-gap"
              onClick={() => setConfirming(true)}
            >
              Cancel my spot
            </button>
          ))}
      </section>
    </main>
  )
}

function StatusBadge({ signup }: Readonly<{ signup: Signup }>) {
  if (signup.status === 'confirmed') {
    return (
      <Badge variant="success">
        <CircleCheck size={14} aria-hidden="true" />
        Confirmed
      </Badge>
    )
  }
  if (signup.status === 'waitlisted') {
    return (
      <Badge variant="warning">
        <Hourglass size={14} aria-hidden="true" />
        Waitlisted
      </Badge>
    )
  }
  return (
    <Badge variant="neutral">
      <CircleX size={14} aria-hidden="true" />
      Cancelled
    </Badge>
  )
}
