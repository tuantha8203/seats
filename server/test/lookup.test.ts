import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { migrateTestDb, resetDb, testPool } from './helpers.js'

const app = createApp(testPool)
const inDays = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString()

async function createEvent(capacity: number): Promise<number> {
  const res = await request(app).post('/api/events').send({ title: 'Go meetup', startsAt: inDays(5), capacity })
  return res.body.id
}
async function signUp(eventId: number, name: string): Promise<{ token: string; signupId: number }> {
  const res = await request(app)
    .post(`/api/events/${eventId}/signups`)
    .send({ name, email: `${name.toLowerCase()}@x.com` })
  return res.body
}
const lookup = (token: unknown) => request(app).post('/api/signups/lookup').send({ token })

describe('POST /api/signups/lookup', () => {
  beforeAll(migrateTestDb)
  beforeEach(resetDb)
  afterAll(() => testPool.end())

  it('returns a confirmed signup with its event', async () => {
    const id = await createEvent(1)
    const an = await signUp(id, 'An')
    const res = await lookup(an.token)
    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      signupId: an.signupId,
      name: 'An',
      status: 'confirmed',
      position: null,
      event: { id, title: 'Go meetup', startsAt: expect.any(String), isPast: false },
    })
  })

  it('returns the current waitlist position', async () => {
    const id = await createEvent(1)
    await signUp(id, 'An')
    await signUp(id, 'Binh')
    const chi = await signUp(id, 'Chi')
    const res = await lookup(chi.token)
    expect(res.body).toMatchObject({ name: 'Chi', status: 'waitlisted', position: 2 })
  })

  it('never returns the email', async () => {
    const id = await createEvent(1)
    const an = await signUp(id, 'An')
    expect(JSON.stringify((await lookup(an.token)).body)).not.toContain('@')
  })

  it('unknown token returns 404', async () => {
    const res = await lookup('not-a-real-token')
    expect(res.status).toBe(404)
    expect(res.body.error.code).toBe('NOT_FOUND')
  })

  it('missing token returns 400', async () => {
    const res = await request(app).post('/api/signups/lookup').send({})
    expect(res.status).toBe(400)
  })
})