import pg from 'pg'
import { migrate } from '../src/migrate.js'

const url = process.env.TEST_DATABASE_URL
if (!url || !url.includes('_test')) {
  throw new Error('TEST_DATABASE_URL must be set and point to a *_test database')
}

export const testPool = new pg.Pool({ connectionString: url })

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