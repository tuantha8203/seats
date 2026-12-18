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
        <h1>My signup</h1>
        {error ? <p className="error">{error}</p> : <p>Loading…</p>}
        <Link to="/">Back to events</Link>
      </main>
    )
  }

  const { event } = signup
  const canCancel = signup.status !== 'cancelled' && !event.isPast

  return (
    <main>
      <h1>My signup</h1>
      <section className="card" style={{ marginTop: 16 }}>
        <p>
          <Link to={`/events/${event.id}`}>
            <strong>{event.title}</strong>
          </Link>{' '}
          <span className="muted">#{event.id}</span>
          <br />
          <span className="muted">{formatDateTime(event.startsAt)}</span>
        </p>
        <p>
          {signup.name}:{' '}
          <strong>
            {signup.status === 'confirmed' && 'Confirmed'}
            {signup.status === 'waitlisted' && `On the waitlist, position ${signup.position}`}
            {signup.status === 'cancelled' && 'Cancelled'}
          </strong>
        </p>
        {event.isPast && signup.status !== 'cancelled' && (
          <p className="muted">This event has started, so this signup can no longer be changed.</p>
        )}

        {error && <p className="error">{error}</p>}

        {canCancel &&
          (confirming ? (
            <div className="row" style={{ justifyContent: 'flex-start' }}>
              <span>Cancel your spot? This cannot be undone.</span>
              <button type="button" className="danger" onClick={cancel} disabled={cancelling}>
                {cancelling ? 'Cancelling…' : 'Yes, cancel'}
              </button>
              <button type="button" className="secondary" onClick={() => setConfirming(false)}>
                Keep my spot
              </button>
            </div>
          ) : (
            <button type="button" className="secondary" onClick={() => setConfirming(true)}>
              Cancel my spot
            </button>
          ))}
      </section>
    </main>
  )
}
