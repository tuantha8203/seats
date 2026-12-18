import pg from 'pg'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { migrate } from '../src/db/migrate.js'

const url = process.env.TEST_DATABASE_URL
if (!url || !url.includes('_test')) {
  throw new Error(
    'TEST_DATABASE_URL must be set and point to a *_test database',
  )
}

export const testPool = new pg.Pool({ connectionString: url })
export const app = createApp(testPool)

/** Empty every table (except migration history) and reset id sequences. */
export async function resetDb(): Promise<void> {
  const { rows } = await testPool.query<{ tablename: string }>(
    `SELECT tablename FROM pg_tables
     WHERE schemaname = 'public' AND tablename <> 'schema_migrations'`,
  )
  if (rows.length === 0) return
  const tables = rows.map((r) => `"${r.tablename}"`).join(', ')
  await testPool.query(`TRUNCATE ${tables} RESTART IDENTITY CASCADE`)
}

/** Make sure the schema exists (idempotent). Call in beforeAll. */
export async function migrateTestDb(): Promise<void> {
  await migrate(testPool)
}

export const inDays = (days: number) =>
  new Date(Date.now() + days * 86_400_000).toISOString()

/** Create an upcoming event through the API and return its id. */
export async function createEvent(
  capacity: number,
  title = 'Go meetup',
): Promise<number> {
  const res = await request(app)
    .post('/api/events')
    .send({ title, startsAt: inDays(5), capacity })
  return res.body.id
}

/** Send a signup request; returns the full response so tests can check its status. */
export const signUp = (eventId: number, name: string, email: string) =>
  request(app).post(`/api/events/${eventId}/signups`).send({ name, email })

/** Sign someone up as test setup; returns just the created signup. */
export async function createSignup(
  eventId: number,
  name: string,
): Promise<{ token: string; signupId: number }> {
  const res = await signUp(eventId, name, `${name.toLowerCase()}@x.com`)
  return res.body
}
