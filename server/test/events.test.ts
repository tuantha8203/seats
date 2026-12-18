import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { migrateTestDb, resetDb, testPool } from './helpers.js'

const app = createApp(testPool)
const inDays = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString()
const valid = { title: 'Go meetup', startsAt: inDays(7), capacity: 3 }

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

  it.each(['999', 'abc', '-1', '1.5'])('GET /api/events/%s returns 404', async (id) => {
    const res = await request(app).get(`/api/events/${id}`)
    expect(res.status).toBe(404)
    expect(res.body.error.code).toBe('NOT_FOUND')
  })
})