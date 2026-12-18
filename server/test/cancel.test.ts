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
async function signUp(eventId: number, name: string): Promise<{ token: string; signupId: number }> {
  const res = await request(app)
    .post(`/api/events/${eventId}/signups`)
    .send({ name, email: `${name.toLowerCase()}@x.com` })
  return res.body
}
const cancel = (token: string) => request(app).post('/api/signups/cancel').send({ token })
const event = async (id: number) => (await request(app).get(`/api/events/${id}`)).body

describe('POST /api/signups/cancel', () => {
  beforeAll(migrateTestDb)
  beforeEach(resetDb)
  afterAll(() => testPool.end())

  it('confirmed attendee cancels: first waitlisted is promoted, the rest move up', async () => {
    const id = await createEvent(1)
    const an = await signUp(id, 'An')
    const binh = await signUp(id, 'Binh')
    await signUp(id, 'Chi')

    const res = await cancel(an.token)
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ status: 'cancelled', promoted: true })

    const ev = await event(id)
    expect(ev.attendees).toEqual([{ name: 'Binh' }])
    expect(ev.waitlist).toEqual([{ name: 'Chi', position: 1 }])

    const outbox = await testPool.query('SELECT type, payload FROM outbox')
    expect(outbox.rows).toEqual([
      { type: 'signup.promoted', payload: { signupId: binh.signupId, eventId: id } },
    ])
  })

  it('confirmed attendee cancels with an empty waitlist: seat is freed, nobody promoted', async () => {
    const id = await createEvent(2)
    const an = await signUp(id, 'An')
    const res = await cancel(an.token)
    expect(res.body).toEqual({ status: 'cancelled', promoted: false })
    expect((await event(id)).seatsLeft).toBe(2)
  })

  it('waitlisted attendee cancels: nobody promoted, people behind move up', async () => {
    const id = await createEvent(1)
    await signUp(id, 'An')
    const binh = await signUp(id, 'Binh')
    await signUp(id, 'Chi')

    const res = await cancel(binh.token)
    expect(res.body).toEqual({ status: 'cancelled', promoted: false })
    const ev = await event(id)
    expect(ev.attendees).toEqual([{ name: 'An' }])
    expect(ev.waitlist).toEqual([{ name: 'Chi', position: 1 }])
    expect((await testPool.query('SELECT 1 FROM outbox')).rowCount).toBe(0)
  })

  it('cancelling twice returns 409 ALREADY_CANCELLED', async () => {
    const id = await createEvent(1)
    const an = await signUp(id, 'An')
    await cancel(an.token)
    const again = await cancel(an.token)
    expect(again.status).toBe(409)
    expect(again.body.error.code).toBe('ALREADY_CANCELLED')
  })

  it('the same token cancelled twice at once promotes only one person', async () => {
    const id = await createEvent(1)
    const an = await signUp(id, 'An')
    await signUp(id, 'Binh')
    await signUp(id, 'Chi')

    const results = await Promise.all([cancel(an.token), cancel(an.token)])
    expect(results.map((r) => r.status).sort()).toEqual([200, 409])
    const ev = await event(id)
    expect(ev.attendees).toEqual([{ name: 'Binh' }])
    expect(ev.waitlist).toEqual([{ name: 'Chi', position: 1 }])
  })

  it('rejects cancelling once the event has started', async () => {
    const id = await createEvent(1)
    const an = await signUp(id, 'An')
    await testPool.query(`UPDATE events SET starts_at = now() - interval '1 minute' WHERE id = $1`, [id])
    const res = await cancel(an.token)
    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('EVENT_STARTED')
  })

  it('unknown token returns 404 and changes nothing', async () => {
    const id = await createEvent(1)
    await signUp(id, 'An')
    const res = await cancel('not-a-real-token')
    expect(res.status).toBe(404)
    expect((await event(id)).attendees).toEqual([{ name: 'An' }])
  })

  it('missing token returns 400', async () => {
    const res = await request(app).post('/api/signups/cancel').send({})
    expect(res.status).toBe(400)
  })

  it('after cancelling, the same email can sign up again as a new signup', async () => {
    const id = await createEvent(1)
    const an = await signUp(id, 'An')
    await signUp(id, 'Binh') // waitlisted, then promoted
    await cancel(an.token)

    const again = await signUp(id, 'An')
    expect(again.token).not.toBe(an.token)
    expect((await event(id)).waitlist).toEqual([{ name: 'An', position: 1 }])
    expect((await cancel(an.token)).status).toBe(409) // old token is dead
  })
})