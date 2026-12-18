import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { migrateTestDb, resetDb, testPool } from './helpers.js'

const app = createApp(testPool)

/** Insert directly so we can also create past events (the API forbids them). */
async function addEvent(title: string, daysFromNow: number, capacity: number): Promise<number> {
  const { rows } = await testPool.query(
    `INSERT INTO events (title, starts_at, capacity)
     VALUES ($1, now() + make_interval(days => $2), $3) RETURNING id`,
    [title, daysFromNow, capacity],
  )
  return Number(rows[0].id)
}
async function addSignup(eventId: number, n: number, status: string): Promise<void> {
  await testPool.query(
    `INSERT INTO signups (event_id, name, email, email_normalized, status, token_hash)
     VALUES ($1, $2, $3, $3, $4, $5)`,
    [eventId, `P${n}`, `p${n}@x.com`, status, `hash-${eventId}-${n}`],
  )
}

describe('GET /api/events', () => {
  beforeAll(migrateTestDb)
  beforeEach(resetDb)
  afterAll(() => testPool.end())

  it('lists only upcoming events, soonest first, with seat counts', async () => {
    await addEvent('Past', -1, 5)
    const later = await addEvent('Later', 10, 5)
    const soon = await addEvent('Soon', 2, 2)
    await addSignup(soon, 1, 'confirmed')
    await addSignup(soon, 2, 'confirmed')
    await addSignup(soon, 3, 'waitlisted')
    await addSignup(soon, 4, 'cancelled')

    const res = await request(app).get('/api/events')
    expect(res.status).toBe(200)
    expect(res.body.map((e: { title: string }) => e.title)).toEqual(['Soon', 'Later'])
    expect(res.body[0]).toMatchObject({ id: soon, capacity: 2, seatsLeft: 0, waitlistCount: 1 })
    expect(res.body[1]).toMatchObject({ id: later, capacity: 5, seatsLeft: 5, waitlistCount: 0 })
    expect(typeof res.body[0].startsAt).toBe('string')
  })

  it('returns an empty list when there are no upcoming events', async () => {
    const res = await request(app).get('/api/events')
    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })
})