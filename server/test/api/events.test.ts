import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { app, inDays, migrateTestDb, resetDb, testPool } from '../helpers.js'

const valid = { title: 'Go meetup', startsAt: inDays(7), capacity: 3 }

/** Insert directly so we can also create past events (the API forbids them). */
async function addEvent(
  title: string,
  daysFromNow: number,
  capacity: number,
): Promise<number> {
  const { rows } = await testPool.query(
    `INSERT INTO events (title, starts_at, capacity)
     VALUES ($1, now() + make_interval(days => $2), $3) RETURNING id`,
    [title, daysFromNow, capacity],
  )
  return Number(rows[0].id)
}
async function addSignup(
  eventId: number,
  n: number,
  status: string,
): Promise<void> {
  await testPool.query(
    `INSERT INTO signups (event_id, name, email, email_normalized, status, token_hash)
     VALUES ($1, $2, $3, $3, $4, $5)`,
    [eventId, `P${n}`, `p${n}@x.com`, status, `hash-${eventId}-${n}`],
  )
}

describe('events', () => {
  beforeAll(migrateTestDb)
  beforeEach(resetDb)
  afterAll(() => testPool.end())

  it('creates an event and returns its id', async () => {
    const res = await request(app).post('/api/events').send(valid)
    expect(res.status).toBe(201)
    expect(res.body).toEqual({ id: 1 })
  })

  it.each([
    ['empty title', { ...valid, title: '   ' }],
    ['missing title', { startsAt: valid.startsAt, capacity: 3 }],
    ['past startsAt', { ...valid, startsAt: inDays(-1) }],
    ['invalid startsAt', { ...valid, startsAt: 'tomorrow' }],
    ['capacity 0', { ...valid, capacity: 0 }],
    ['capacity 1.5', { ...valid, capacity: 1.5 }],
    ['capacity too large', { ...valid, capacity: 1_000_001 }],
    ['capacity as string', { ...valid, capacity: '3' }],
  ])('rejects %s with 400', async (_name, body) => {
    const res = await request(app).post('/api/events').send(body)
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('returns a new event with all seats left and empty lists', async () => {
    const { body: created } = await request(app).post('/api/events').send(valid)
    const res = await request(app).get(`/api/events/${created.id}`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      id: created.id,
      title: 'Go meetup',
      startsAt: valid.startsAt,
      capacity: 3,
      seatsLeft: 3,
      isPast: false,
      attendees: [],
      waitlist: [],
    })
  })

  it.each(['999', 'abc', '-1', '1.5'])(
    'GET /api/events/%s returns 404',
    async (id) => {
      const res = await request(app).get(`/api/events/${id}`)
      expect(res.status).toBe(404)
      expect(res.body.error.code).toBe('NOT_FOUND')
    },
  )

  describe('GET /api/events', () => {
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
      expect(res.body.map((e: { title: string }) => e.title)).toEqual([
        'Soon',
        'Later',
      ])
      expect(res.body[0]).toMatchObject({
        id: soon,
        capacity: 2,
        seatsLeft: 0,
        waitlistCount: 1,
      })
      expect(res.body[1]).toMatchObject({
        id: later,
        capacity: 5,
        seatsLeft: 5,
        waitlistCount: 0,
      })
      expect(typeof res.body[0].startsAt).toBe('string')
    })

    it('returns an empty list when there are no upcoming events', async () => {
      const res = await request(app).get('/api/events')
      expect(res.status).toBe(200)
      expect(res.body).toEqual([])
    })
  })
})
