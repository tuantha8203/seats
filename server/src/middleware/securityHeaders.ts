import type { RequestHandler } from 'express'

export const securityHeaders: RequestHandler = (_req, res, next) => {
  res.set({
    'Referrer-Policy': 'no-referrer', // keep tokens out of Referer headers
    'Content-Security-Policy': "default-src 'self'",
    'X-Content-Type-Options': 'nosniff',
  })
  next()
}
