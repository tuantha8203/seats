import type pg from 'pg'
import type { ActiveSignupStatus } from '../services/signups.js'
import { createToken, hashToken } from '../utils/token.js'
import { withTransaction } from './transaction.js'

const DEMO: {
  title: string
  inDays: number
  capacity: number
  people: [string, ActiveSignupStatus][]
}[] = [
  {
    title: 'Go meetup',
    inDays: 7,
    capacity: 10,
    people: [
      ['An', 'confirmed'],
      ['Binh', 'confirmed'],
      ['Chi', 'confirmed'],
    ],
  },
  {
    title: 'React workshop',
    inDays: 3,
    capacity: 2,
    people: [
      ['Dung', 'confirmed'],
      ['Giang', 'confirmed'],
      ['Hoa', 'waitlisted'],
      ['Khoa', 'waitlisted'],
    ],
  },
  {
    title: 'Year-end party',
    inDays: -1,
    capacity: 5,
    people: [
      ['Lan', 'confirmed'],
      ['Minh', 'confirmed'],
    ],
  },
]

/** Insert demo events (F2) only into an empty database. Returns true if it seeded. */
export async function seed(pool: pg.Pool): Promise<boolean> {
  return withTransaction(pool, async (client) => {
    // Lock so two instances starting together can't both seed
    await client.query('LOCK TABLE events IN EXCLUSIVE MODE')
    const { rows } = await client.query<{ n: number }>(
      'SELECT count(*)::int AS n FROM events',
    )
    if (rows[0].n > 0) return false

    for (const ev of DEMO) {
      const inserted = await client.query<{ id: string }>(
        `INSERT INTO events (title, starts_at, capacity)
         VALUES ($1, date_trunc('hour', now()) + make_interval(days => $2), $3) RETURNING id`,
        [ev.title, ev.inDays, ev.capacity],
      )
      const eventId = inserted.rows[0].id
      for (const [name, status] of ev.people) {
        const email = `${name.toLowerCase()}@example.com`
        // Random tokens that are never shown: nobody needs to cancel demo signups
        await client.query(
          `INSERT INTO signups (event_id, name, email, email_normalized, status, token_hash)
           VALUES ($1, $2, $3, $3, $4, $5)`,
          [eventId, name, email, status, hashToken(createToken())],
        )
      }
    }
    return true
  })
}
