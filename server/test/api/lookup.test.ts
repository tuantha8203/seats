import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  app,
  createEvent,
  createSignup,
  migrateTestDb,
  resetDb,
  testPool,
} from '../helpers.js'

const lookup = (token: unknown) =>
  request(app).post('/api/signups/lookup').send({ token })

describe('POST /api/signups/lookup', () => {
  beforeAll(migrateTestDb)
  beforeEach(resetDb)
  afterAll(() => testPool.end())

  it('returns a confirmed signup with its event', async () => {
    const id = await createEvent(1)
    const an = await createSignup(id, 'An')
    const res = await lookup(an.token)
    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      signupId: an.signupId,
      name: 'An',
      status: 'confirmed',
      position: null,
      event: {
        id,
        title: 'Go meetup',
        startsAt: expect.any(String),
        isPast: false,
      },
    })
  })

  it('returns the current waitlist position', async () => {
    const id = await createEvent(1)
    await createSignup(id, 'An')
    await createSignup(id, 'Binh')
    const chi = await createSignup(id, 'Chi')
    const res = await lookup(chi.token)
    expect(res.body).toMatchObject({
      name: 'Chi',
      status: 'waitlisted',
      position: 2,
    })
  })

  it('never returns the email', async () => {
    const id = await createEvent(1)
    const an = await createSignup(id, 'An')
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
