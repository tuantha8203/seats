# Task 05 · Create and view an event

Phase 2: Backend · Estimate ~15m

- **Goal:** `POST /api/events`, `GET /api/events/:id`.
- **Files:** `validation.ts`, `services/events.ts`, `routes.ts`.
- **Tests first:** valid create → 201 `{id}`; 400 for empty title, past `startsAt`, capacity 0 / 1.5 / 1,000,001; `GET` unknown id → 404; `GET` new event → `seatsLeft = capacity`, empty attendees and waitlist.
- **Check:** create one with `curl`, then fetch it.
- **Commit:** `feat(events): create and view events`
