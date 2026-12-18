import { createHash } from 'node:crypto'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { migrateTestDb, resetDb, testPool } from './helpers.js'

const app = createApp(testPool)
const inDays = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString()

async function createEvent(capacity: number): Promise<number> {
  const res = await request(app).post('/api/events').send({ title: 'E', startsAt: inDays(5), capacity })
  return res.body.id
}
const signUp = (eventId: number, name: string, email: string) =>
  request(app).post(`/api/events/${eventId}/signups`).send({ name, email })

describe('POST /api/events/:id/signups', () => {
  beforeAll(migrateTestDb)
  beforeEach(resetDb)
  afterAll(() => testPool.end())

  it('confirms while there is room, then waitlists with positions', async () => {
    const id = await createEvent(2)
    const a = await signUp(id, 'An', 'an@x.com')
    const b = await signUp(id, 'Binh', 'binh@x.com')
    const c = await signUp(id, 'Chi', 'chi@x.com')
    const d = await signUp(id, 'Dung', 'dung@x.com')

    expect(a.status).toBe(201)
    expect(a.body).toMatchObject({ status: 'confirmed', position: null })
    expect(b.body).toMatchObject({ status: 'confirmed', position: null })
    expect(c.body).toMatchObject({ status: 'waitlisted', position: 1 })
    expect(d.body).toMatchObject({ status: 'waitlisted', position: 2 })
    expect(typeof a.body.signupId).toBe('number')
    expect(a.body.token).toMatch(/^[A-Za-z0-9_-]{43}$/) // 32 random bytes, base64url
  })

  it('rejects the same email twice for one event, ignoring case and spaces', async () => {
    const id = await createEvent(5)
    await signUp(id, 'An', 'an@x.com')
    const dup = await signUp(id, 'An again', '  AN@X.com ')
    expect(dup.status).toBe(409)
    expect(dup.body.error.code).toBe('ALREADY_SIGNED_UP')
  })

  it('allows the same email on different events', async () => {
    const e1 = await createEvent(5)
    const e2 = await createEvent(5)
    expect((await signUp(e1, 'An', 'an@x.com')).status).toBe(201)
    expect((await signUp(e2, 'An', 'an@x.com')).status).toBe(201)
  })

  it('rejects signups for an event that has started', async () => {
    const { rows } = await testPool.query(
      `INSERT INTO events (title, starts_at, capacity) VALUES ('Past', now() - interval '1 hour', 5) RETURNING id`,
    )
    const res = await signUp(Number(rows[0].id), 'An', 'an@x.com')
    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('EVENT_STARTED')
  })

  it('returns 404 for an unknown event', async () => {
    const res = await signUp(999, 'An', 'an@x.com')
    expect(res.status).toBe(404)
  })

  it.each([
    ['empty name', { name: '  ', email: 'an@x.com' }],
    ['bad email', { name: 'An', email: 'not-an-email' }],
    ['missing email', { name: 'An' }],
  ])('rejects %s with 400', async (_n, body) => {
    const id = await createEvent(5)
    const res = await request(app).post(`/api/events/${id}/signups`).send(body)
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('shows names on the event page but never emails', async () => {
    const id = await createEvent(1)
    await signUp(id, 'An', 'an@x.com')
    await signUp(id, 'Binh', 'binh@x.com')
    const res = await request(app).get(`/api/events/${id}`)
    expect(res.body.seatsLeft).toBe(0)
    expect(res.body.attendees).toEqual([{ name: 'An' }])
    expect(res.body.waitlist).toEqual([{ name: 'Binh', position: 1 }])
    expect(JSON.stringify(res.body)).not.toContain('@')
  })

  it('stores only a SHA-256 hash of the token', async () => {
    const id = await createEvent(1)
    const { body } = await signUp(id, 'An', 'an@x.com')
    const { rows } = await testPool.query('SELECT token_hash FROM signups WHERE id = $1', [body.signupId])
    expect(rows[0].token_hash).not.toBe(body.token)
    expect(rows[0].token_hash).toBe(createHash('sha256').update(body.token).digest('hex'))
  })
})