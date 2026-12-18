import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { resetDb, testPool } from '../helpers.js'

describe('test database', () => {
  beforeEach(resetDb)
  afterAll(() => testPool.end())

  it('connects to seats_test, not the dev database', async () => {
    const { rows } = await testPool.query('SELECT current_database() AS db')
    expect(rows[0].db).toBe('seats_test')
  })
})
