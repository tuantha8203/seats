import type pg from 'pg'
import { withTransaction } from '../db/transaction.js'
import { AppError } from '../errors.js'
import { createToken, hashToken } from '../utils/token.js'
import type { SignupInput } from '../validation.js'

/** Mirrors the signup_status enum in the database. */
export type SignupStatus = 'confirmed' | 'waitlisted' | 'cancelled'
export type ActiveSignupStatus = Exclude<SignupStatus, 'cancelled'>

/**
 * Sign up for an event: confirmed if a seat is free, otherwise waitlisted.
 * The event row is locked (FOR UPDATE) so concurrent signups are counted one at a time (D1).
 */
export async function signUp(
  pool: pg.Pool,
  eventId: number,
  input: SignupInput,
) {
  return withTransaction(pool, async (client) => {
    const ev = await client.query<{ capacity: number; started: boolean }>(
      'SELECT capacity, starts_at <= now() AS started FROM events WHERE id = $1 FOR UPDATE',
      [eventId],
    )
    if (ev.rowCount === 0)
      throw new AppError(404, 'NOT_FOUND', 'Event not found')
    if (ev.rows[0].started)
      throw new AppError(409, 'EVENT_STARTED', 'This event has already started')

    const { rows } = await client.query<{ confirmed: number }>(
      `SELECT count(*)::int AS confirmed FROM signups WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId],
    )
    const status: ActiveSignupStatus =
      rows[0].confirmed < ev.rows[0].capacity ? 'confirmed' : 'waitlisted'

    const token = createToken()
    let signupId: number
    try {
      const ins = await client.query<{ id: string }>(
        `INSERT INTO signups (event_id, name, email, email_normalized, status, token_hash)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [
          eventId,
          input.name,
          input.email,
          input.email.toLowerCase(),
          status,
          hashToken(token),
        ],
      )
      signupId = Number(ins.rows[0].id)
    } catch (err) {
      // Unique index on (event_id, email_normalized) for active signups (D4)
      if ((err as { code?: string }).code === '23505') {
        throw new AppError(
          409,
          'ALREADY_SIGNED_UP',
          'This email is already signed up for this event',
        )
      }
      throw err
    }

    const position =
      status === 'waitlisted'
        ? await waitlistPosition(client, eventId, signupId)
        : null
    return { signupId, status, position, token }
  })
}

/** Position is computed, never stored: waitlisted signups with an id <= mine (D3). */
export async function waitlistPosition(
  db: pg.Pool | pg.PoolClient,
  eventId: number,
  signupId: number,
) {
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
    status: SignupStatus
    event_id: string
    title: string
    starts_at: Date
  }>(
    `SELECT s.id, s.name, s.status, e.id AS event_id, e.title, e.starts_at
     FROM signups s JOIN events e ON e.id = s.event_id
     WHERE s.token_hash = $1`,
    [hashToken(token)],
  )
  if (rows.length === 0)
    throw new AppError(404, 'NOT_FOUND', 'Signup not found')
  const s = rows[0]
  const signupId = Number(s.id)
  const eventId = Number(s.event_id)
  return {
    signupId,
    name: s.name,
    status: s.status,
    position:
      s.status === 'waitlisted'
        ? await waitlistPosition(pool, eventId, signupId)
        : null,
    event: {
      id: eventId,
      title: s.title,
      startsAt: s.starts_at.toISOString(),
      isPast: s.starts_at.getTime() <= Date.now(),
    },
  }
}

/**
 * Give a freed seat to the first waitlisted person, if any, and write an outbox row (E1).
 * Must run in the transaction that freed the seat and holds the event row lock (D2).
 */
async function promoteNextWaitlisted(
  client: pg.PoolClient,
  eventId: number,
): Promise<boolean> {
  const next = await client.query<{ id: string }>(
    `SELECT id FROM signups WHERE event_id = $1 AND status = 'waitlisted' ORDER BY id LIMIT 1`,
    [eventId],
  )
  if (next.rows.length === 0) return false

  const signupId = Number(next.rows[0].id)
  await client.query(
    `UPDATE signups SET status = 'confirmed', promoted_at = now() WHERE id = $1`,
    [signupId],
  )
  await client.query(
    `INSERT INTO outbox (type, payload) VALUES ('signup.promoted', $1)`,
    [{ signupId, eventId }],
  )
  return true
}

/**
 * Cancel a signup by its secret token. If a confirmed attendee cancels, the first
 * waitlisted person is promoted in the same transaction (D2) and an outbox row is
 * written for the future notification worker (E1).
 */
export async function cancel(pool: pg.Pool, token: string) {
  const tokenHash = hashToken(token)
  return withTransaction(pool, async (client) => {
    const found = await client.query<{ id: string; event_id: string }>(
      'SELECT id, event_id FROM signups WHERE token_hash = $1',
      [tokenHash],
    )
    if (found.rowCount === 0)
      throw new AppError(404, 'NOT_FOUND', 'Signup not found')
    const signupId = Number(found.rows[0].id)
    const eventId = Number(found.rows[0].event_id)

    // Same lock order as signUp: event row first, then signups (avoids deadlocks)
    const ev = await client.query<{ started: boolean }>(
      'SELECT starts_at <= now() AS started FROM events WHERE id = $1 FOR UPDATE',
      [eventId],
    )
    // Re-read under the lock: a concurrent cancel may have just changed it
    const s = await client.query<{ status: SignupStatus }>(
      'SELECT status FROM signups WHERE id = $1',
      [signupId],
    )
    const status = s.rows[0].status
    if (status === 'cancelled')
      throw new AppError(
        409,
        'ALREADY_CANCELLED',
        'This signup is already cancelled',
      )
    if (ev.rows[0].started)
      throw new AppError(409, 'EVENT_STARTED', 'This event has already started')

    await client.query(
      `UPDATE signups SET status = 'cancelled', cancelled_at = now() WHERE id = $1`,
      [signupId],
    )

    // Only a freed seat promotes someone; leaving the waitlist does not (B3)
    const promoted =
      status === 'confirmed' && (await promoteNextWaitlisted(client, eventId))
    return { status: 'cancelled' as const, promoted }
  })
}
