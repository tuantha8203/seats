import { UsersRound } from 'lucide-react'
import { useState, type SubmitEvent } from 'react'
import { api, ApiError, type SignupResult } from '../../api'
import { ErrorMessage } from '../../components/ErrorMessage'

export function SignupForm({
  eventId,
  onDone,
}: Readonly<{ eventId: number; onDone: (r: SignupResult) => void }>) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(e: SubmitEvent) {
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
        <UsersRound size={18} aria-hidden="true" />
        Sign up
      </h2>
      <label htmlFor="signup-name">Name</label>
      <input
        id="signup-name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />

      <label htmlFor="signup-email">Email</label>
      <input
        id="signup-email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />

      {error && <ErrorMessage>{error}</ErrorMessage>}
      <button type="submit" disabled={submitting}>
        {submitting ? 'Signing up…' : 'Sign up'}
      </button>
    </form>
  )
}
