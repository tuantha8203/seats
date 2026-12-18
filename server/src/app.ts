import express from 'express'
import path from 'node:path'
import type pg from 'pg'
import { errorHandler, notFoundApi } from './errors.js'
import { apiRoutes } from './routes.js'

export function createApp(pool: pg.Pool, opts: { webDist?: string } = {}) {
  const app = express()
  app.disable('x-powered-by')

  app.use((_req, res, next) => {
    res.set({
      'Referrer-Policy': 'no-referrer', // keep tokens out of Referer headers
      'Content-Security-Policy': "default-src 'self'",
      'X-Content-Type-Options': 'nosniff',
    })
    next()
  })
  app.use(express.json())

  const api = express.Router()
  api.get('/health', async (_req, res) => {
    await pool.query('SELECT 1')
    res.json({ ok: true })
  })
  api.use(apiRoutes(pool))
  api.use(notFoundApi)
  app.use('/api', api)

  // Serve the built React app (production / docker)
  if (opts.webDist) {
    const webDist = path.resolve(opts.webDist)
    app.use(express.static(webDist))
    app.get('/{*splat}', (_req, res) => res.sendFile(path.join(webDist, 'index.html')))
  }

  app.use(errorHandler)
  return app
}