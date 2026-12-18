import { Router } from 'express'
import type pg from 'pg'
import { createEvent, getEvent, listUpcomingEvents } from './services/events.js'
import { createEventSchema, parse, parseId } from './validation.js'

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

  return r
}