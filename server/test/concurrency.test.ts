import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { migrateTestDb, resetDb, testPool } from './helpers.js'

const app = createApp(testPool)
const inDays = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString()

async function createEvent(capacity: number): Promise<number> {
  const res = await request(app).post('/api/events').send({ title: 'Hot event', startsAt: inDays(5), capacity })
  return res.body.id
}
const signUp = (eventId: number, name: string, email: string) =>
  request(app).post(`/api/events/${eventId}/signups`).send({ name, email })

describe('concurrent signups', () => {
  beforeAll(migrateTestDb)
  beforeEach(resetDb)
  afterAll(() => testPool.end())

  it('20 people racing for 5 seats: exactly 5 confirmed, 15 waitlisted in order (D1)', async () => {
    const id = await createEvent(5)
    const results = await Promise.all(
      Array.from({ length: 20 }, (_, i) => signUp(id, `P${i}`, `p${i}@x.com`)),
    )

    expect(results.every((r) => r.status === 201)).toBe(true)
    const confirmed = results.filter((r) => r.body.status === 'confirmed')
    const waitlisted = results.filter((r) => r.body.status === 'waitlisted')
    expect(confirmed).toHaveLength(5)
    expect(waitlisted).toHaveLength(15)
    // Positions are 1..15 with no gaps or duplicates
    expect(waitlisted.map((r) => r.body.position).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 15 }, (_, i) => i + 1),
    )

    // And the database agrees: never more confirmed than capacity
    const { rows } = await testPool.query(
      `SELECT count(*)::int AS n FROM signups WHERE event_id = $1 AND status = 'confirmed'`,
      [id],
    )
    expect(rows[0].n).toBe(5)
  })

  it('the same email sent 5 times at once is accepted only once (D4)', async () => {
    const id = await createEvent(10)
    const results = await Promise.all(Array.from({ length: 5 }, () => signUp(id, 'An', 'an@x.com')))

    expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409, 409, 409])
    const { rows } = await testPool.query('SELECT count(*)::int AS n FROM signups WHERE event_id = $1', [id])
    expect(rows[0].n).toBe(1)
  })
})