import { describe, expect, it } from 'vitest'
import { loadConfig } from '../src/config.js'

const DATABASE_URL = 'postgres://localhost/seats'

describe('loadConfig', () => {
  it('applies defaults', () => {
    expect(loadConfig({ DATABASE_URL })).toEqual({
      databaseUrl: DATABASE_URL,
      port: 3000,
      webDist: '../web/dist',
    })
  })

  it('reads PORT and WEB_DIST', () => {
    expect(
      loadConfig({ DATABASE_URL, PORT: '8080', WEB_DIST: '/app/web' }),
    ).toMatchObject({
      port: 8080,
      webDist: '/app/web',
    })
  })

  it.each([{}, { DATABASE_URL: '' }])(
    'names DATABASE_URL when it is missing: %j',
    (env) => {
      expect(() => loadConfig(env)).toThrow('DATABASE_URL: is required')
    },
  )

  it('rejects an invalid PORT', () => {
    expect(() => loadConfig({ DATABASE_URL, PORT: 'abc' })).toThrow('PORT')
  })
})
