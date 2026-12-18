import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { seed } from '../../src/db/seed.js'
import { app, migrateTestDb, resetDb, testPool } from '../helpers.js'

describe('seed', () => {
  beforeAll(migrateTestDb)
  beforeEach(resetDb)
  afterAll(() => testPool.end())

  it('creates an open event, a full event with a waitlist, and a past event', async () => {
    expect(await seed(testPool)).toBe(true)

    // Upcoming list: the past event is hidden
    const list = (await request(app).get('/api/events')).body
    expect(list.map((e: { title: string }) => e.title)).toEqual([
      'React workshop',
      'Go meetup',
    ])

    const [workshop, meetup] = list
    expect(workshop).toMatchObject({
      capacity: 2,
      seatsLeft: 0,
      waitlistCount: 2,
    })
    expect(meetup).toMatchObject({
      capacity: 10,
      seatsLeft: 7,
      waitlistCount: 0,
    })

    const past = await testPool.query(
      `SELECT id FROM events WHERE starts_at < now()`,
    )
    expect(past.rowCount).toBe(1)
    const pastEvent = (await request(app).get(`/api/events/${past.rows[0].id}`))
      .body
    expect(pastEvent).toMatchObject({ title: 'Year-end party', isPast: true })
    expect(pastEvent.attendees).toHaveLength(2)
  })

  it('does nothing when events already exist', async () => {
    await seed(testPool)
    expect(await seed(testPool)).toBe(false)
    const { rows } = await testPool.query(
      'SELECT count(*)::int AS n FROM events',
    )
    expect(rows[0].n).toBe(3)
  })
})
