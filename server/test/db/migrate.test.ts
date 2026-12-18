import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { migrate } from '../../src/db/migrate.js'
import { testPool } from '../helpers.js'

describe('migrate', () => {
  beforeAll(async () => {
    // Start from an empty schema so we test a real first run
    await testPool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;')
  })
  afterAll(() => testPool.end())

  it('applies 001_init.sql once, even when run twice', async () => {
    expect(await migrate(testPool)).toEqual(['001_init.sql'])
    expect(await migrate(testPool)).toEqual([])
    const { rows } = await testPool.query('SELECT name FROM schema_migrations')
    expect(rows.map((r) => r.name)).toEqual(['001_init.sql'])
  })

  it('creates events, signups and outbox', async () => {
    const { rows } = await testPool.query(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`,
    )
    expect(rows.map((r) => r.tablename)).toEqual(
      expect.arrayContaining(['events', 'outbox', 'signups']),
    )
  })

  it('allows only one active signup per normalized email per event', async () => {
    const ev = await testPool.query(
      `INSERT INTO events (title, starts_at, capacity) VALUES ('t', now() + interval '1 day', 1) RETURNING id`,
    )
    const id = ev.rows[0].id
    const insert = (status: string, hash: string) =>
      testPool.query(
        `INSERT INTO signups (event_id, name, email, email_normalized, status, token_hash)
         VALUES ($1, 'A', 'a@x.com', 'a@x.com', $2, $3)`,
        [id, status, hash],
      )
    await insert('confirmed', 'h1')
    await expect(insert('waitlisted', 'h2')).rejects.toMatchObject({
      code: '23505',
    })
    // a cancelled row does not block a new signup
    await testPool.query(
      `UPDATE signups SET status = 'cancelled' WHERE token_hash = 'h1'`,
    )
    await expect(insert('confirmed', 'h3')).resolves.toBeTruthy()
  })
})
