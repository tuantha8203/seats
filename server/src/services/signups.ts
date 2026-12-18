import { createHash, randomBytes } from 'node:crypto'
import type pg from 'pg'
import { withTransaction } from '../db.js'
import { AppError } from '../errors.js'
import type { SignupInput } from '../validation.js'

export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

/**
 * Sign up for an event: confirmed if a seat is free, otherwise waitlisted.
 * The event row is locked (FOR UPDATE) so concurrent signups are counted one at a time (D1).
 */
export async function signUp(pool: pg.Pool, eventId: number, input: SignupInput) {
  return withTransaction(pool, async (client) => {
    const ev = await client.query<{ capacity: number; started: boolean }>(
      'SELECT capacity, starts_at <= now() AS started FROM events WHERE id = $1 FOR UPDATE',
      [eventId],
    )
    if (ev.rowCount === 0) throw new AppError(404, 'NOT_FOUND', 'Event not found')
    if (ev.rows[0].started) throw new AppError(409, 'EVENT_STARTED', 'This event has already started')

    const { rows } = await client.query<{ confirmed: number }>(
      `SELECT count(*)::int AS confirmed FROM signups WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId],
    )
    const status = rows[0].confirmed < ev.rows[0].capacity ? 'confirmed' : 'waitlisted'

    const token = randomBytes(32).toString('base64url')
    let signupId: number
    try {
      const ins = await client.query<{ id: string }>(
        `INSERT INTO signups (event_id, name, email, email_normalized, status, token_hash)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [eventId, input.name, input.email, input.email.toLowerCase(), status, hashToken(token)],
      )
      signupId = Number(ins.rows[0].id)
    } catch (err) {
      // Unique index on (event_id, email_normalized) for active signups (D4)
      if ((err as { code?: string }).code === '23505') {
        throw new AppError(409, 'ALREADY_SIGNED_UP', 'This email is already signed up for this event')
      }
      throw err
    }

    const position = status === 'waitlisted' ? await waitlistPosition(client, eventId, signupId) : null
    return { signupId, status, position, token }
  })
}

/** Position is computed, never stored: waitlisted signups with an id <= mine (D3). */
export async function waitlistPosition(db: pg.Pool | pg.PoolClient, eventId: number, signupId: number) {
  const { rows } = await db.query<{ position: number }>(
    `SELECT count(*)::int AS position FROM signups
     WHERE event_id = $1 AND status = 'waitlisted' AND id <= $2`,
    [eventId, signupId],
  )
  return rows[0].position
}

/** The attendee's own view of their signup, found by its secret token (E2). */
export async function getMySignup(pool: pg.Pool, token: string) {
  const { rows } = await pool.query<{
    id: string
    name: string
    status: 'confirmed' | 'waitlisted' | 'cancelled'
    event_id: string
    title: string
    starts_at: Date
  }>(
    `SELECT s.id, s.name, s.status, e.id AS event_id, e.title, e.starts_at
     FROM signups s JOIN events e ON e.id = s.event_id
     WHERE s.token_hash = $1`,
    [hashToken(token)],
  )
  if (rows.length === 0) throw new AppError(404, 'NOT_FOUND', 'Signup not found')
  const s = rows[0]
  const signupId = Number(s.id)
  const eventId = Number(s.event_id)
  return {
    signupId,
    name: s.name,
    status: s.status,
    position: s.status === 'waitlisted' ? await waitlistPosition(pool, eventId, signupId) : null,
    event: {
      id: eventId,
      title: s.title,
      startsAt: s.starts_at.toISOString(),
      isPast: s.starts_at.getTime() <= Date.now(),
    },
  }
}