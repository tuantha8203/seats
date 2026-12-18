import express from 'express'
import path from 'node:path'
import type pg from 'pg'
import { errorHandler, notFoundApi } from './middleware/errorHandler.js'
import { securityHeaders } from './middleware/securityHeaders.js'
import { apiRoutes } from './routes.js'

export function createApp(pool: pg.Pool, opts: { webDist?: string } = {}) {
  const app = express()
  app.disable('x-powered-by')

  app.use(securityHeaders)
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
    app.get('/{*splat}', (_req, res) =>
      res.sendFile(path.join(webDist, 'index.html')),
    )
  }

  app.use(errorHandler)
  return app
}
