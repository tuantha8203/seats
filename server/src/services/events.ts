import type pg from 'pg'
import { AppError } from '../errors.js'
import type { CreateEventInput } from '../validation.js'
import type { ActiveSignupStatus } from './signups.js'

export async function createEvent(
  pool: pg.Pool,
  input: CreateEventInput,
): Promise<{ id: number }> {
  const { rows } = await pool.query<{ id: string }>(
    'INSERT INTO events (title, starts_at, capacity) VALUES ($1, $2, $3) RETURNING id',
    [input.title, input.startsAt, input.capacity],
  )
  return { id: Number(rows[0].id) }
}

export async function getEvent(pool: pg.Pool, id: number) {
  const ev = await pool.query<{
    id: string
    title: string
    starts_at: Date
    capacity: number
  }>('SELECT id, title, starts_at, capacity FROM events WHERE id = $1', [id])
  if (ev.rowCount === 0) throw new AppError(404, 'NOT_FOUND', 'Event not found')
  const e = ev.rows[0]

  // Names only: emails are never returned (A3). Order by id = signup order (D3).
  const signups = await pool.query<{
    name: string
    status: ActiveSignupStatus
  }>(
    `SELECT name, status FROM signups
     WHERE event_id = $1 AND status <> 'cancelled'
     ORDER BY id`,
    [id],
  )
  const attendees = signups.rows
    .filter((s) => s.status === 'confirmed')
    .map((s) => ({ name: s.name }))
  const waitlist = signups.rows
    .filter((s) => s.status === 'waitlisted')
    .map((s, i) => ({ name: s.name, position: i + 1 }))

  return {
    id: Number(e.id),
    title: e.title,
    startsAt: e.starts_at.toISOString(),
    capacity: e.capacity,
    seatsLeft: Math.max(0, e.capacity - attendees.length),
    isPast: e.starts_at.getTime() <= Date.now(),
    attendees,
    waitlist,
  }
}

/** Upcoming events, soonest first, with live seat and waitlist counts (C3). */
export async function listUpcomingEvents(pool: pg.Pool) {
  const { rows } = await pool.query<{
    id: string
    title: string
    starts_at: Date
    capacity: number
    confirmed: number
    waitlisted: number
  }>(
    `SELECT e.id, e.title, e.starts_at, e.capacity,
            count(*) FILTER (WHERE s.status = 'confirmed')::int  AS confirmed,
            count(*) FILTER (WHERE s.status = 'waitlisted')::int AS waitlisted
     FROM events e
     LEFT JOIN signups s ON s.event_id = e.id
     WHERE e.starts_at > now()
     GROUP BY e.id
     ORDER BY e.starts_at, e.id`,
  )
  return rows.map((r) => ({
    id: Number(r.id),
    title: r.title,
    startsAt: r.starts_at.toISOString(),
    capacity: r.capacity,
    seatsLeft: Math.max(0, r.capacity - r.confirmed),
    waitlistCount: r.waitlisted,
  }))
}
