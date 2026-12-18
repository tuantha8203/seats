import { Router } from 'express'
import type pg from 'pg'
import { createEvent, getEvent, listUpcomingEvents } from './services/events.js'
import { signUp } from './services/signups.js'
import { createEventSchema, parse, parseId, signupSchema } from './validation.js'

export function apiRoutes(pool: pg.Pool): Router {
  const r = Router()

  r.get('/events', async (_req, res) => {
    res.json(await listUpcomingEvents(pool))
  })

  r.post('/events', async (req, res) => {
    const input = parse(createEventSchema, req.body)
    res.status(201).json(await createEvent(pool, input))
  })

  r.get('/events/:id', async (req, res) => {
    res.json(await getEvent(pool, parseId(req.params.id)))
  })

  r.post('/events/:id/signups', async (req, res) => {
    const eventId = parseId(req.params.id)
    const input = parse(signupSchema, req.body)
    res.status(201).json(await signUp(pool, eventId, input))
  })

  return r
}