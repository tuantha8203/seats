# Seats — Implementation spec

Implements the decisions in `DECISIONS.md` (references like D1, B3 point there).
Stack: Express 5 + TypeScript, PostgreSQL 17 via `pg` with hand-written SQL, zod, React + Vite + TypeScript, Vitest + Supertest.

---

## 1. Data model

```sql
-- 001_init.sql
CREATE TABLE events (
  id          BIGSERIAL PRIMARY KEY,
  title       TEXT        NOT NULL,
  starts_at   TIMESTAMPTZ NOT NULL,                                   -- stored in UTC (F1)
  capacity    INTEGER     NOT NULL CHECK (capacity BETWEEN 1 AND 1000000), -- B5
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TYPE signup_status AS ENUM ('confirmed', 'waitlisted', 'cancelled');

CREATE TABLE signups (
  id               BIGSERIAL PRIMARY KEY,          -- also defines waitlist order (D3)
  event_id         BIGINT        NOT NULL REFERENCES events(id),
  name             TEXT          NOT NULL,
  email            TEXT          NOT NULL,          -- as typed, never returned by the API (A3)
  email_normalized TEXT          NOT NULL,          -- trim + lowercase (B1)
  status           signup_status NOT NULL,
  token_hash       TEXT          NOT NULL UNIQUE,   -- sha256(token), hex (A2)
  created_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
  promoted_at      TIMESTAMPTZ,
  cancelled_at     TIMESTAMPTZ
);

-- One active signup per email per event; cancelled rows don't count, so re-signup works (B1, B2, D4)
CREATE UNIQUE INDEX signups_one_active_per_email
  ON signups (event_id, email_normalized)
  WHERE status <> 'cancelled';

CREATE INDEX signups_event_status_id ON signups (event_id, status, id);

-- Notification outbox (E1): written, not yet sent
CREATE TABLE outbox (
  id           BIGSERIAL PRIMARY KEY,
  type         TEXT        NOT NULL,               -- 'signup.promoted'
  payload      JSONB       NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ
);
```

**Token hashing:** the token is 32 random bytes (`crypto.randomBytes(32).toString('base64url')`). It is stored as SHA-256, not bcrypt: a 256-bit random token can't be brute-forced, so a fast hash is enough and allows a direct indexed lookup.

**Migrations:** plain `.sql` files in `server/migrations/`, applied in filename order at startup by a small runner. It keeps a `schema_migrations(name, applied_at)` table, runs each file in a transaction, and holds `pg_advisory_lock` so two app instances can't migrate at once.

---

## 2. Core logic (`server/src/services/`)

All writes for one event go through the same lock order: **lock the event row first**, then touch signups. This avoids deadlocks between signup and cancel.

### `signUp(eventId, name, email)`
```
BEGIN
  SELECT * FROM events WHERE id = $1 FOR UPDATE           -- D1
  not found                      → 404 NOT_FOUND
  starts_at <= now()             → 409 EVENT_STARTED      -- B4
  confirmed = SELECT count(*) ... status = 'confirmed'
  status = confirmed < capacity ? 'confirmed' : 'waitlisted'
  token = random; INSERT signup (token_hash = sha256(token))
  unique violation (23505)       → 409 ALREADY_SIGNED_UP  -- D4
COMMIT
return { signupId, status, position (null if confirmed), token }
```

### `cancel(token)`
```
BEGIN
  s = SELECT id, event_id FROM signups WHERE token_hash = $1
  not found                      → 404 NOT_FOUND
  SELECT * FROM events WHERE id = s.event_id FOR UPDATE   -- same lock as signUp
  s = SELECT * FROM signups WHERE id = s.id                -- re-read under the lock
  s.status = 'cancelled'         → 409 ALREADY_CANCELLED
  starts_at <= now()             → 409 EVENT_STARTED      -- B4
  UPDATE signups SET status = 'cancelled', cancelled_at = now()
  if s was 'confirmed':                                    -- B3: leaving the waitlist promotes no one
    next = SELECT ... status = 'waitlisted' ORDER BY id LIMIT 1
    if next: UPDATE next → 'confirmed', promoted_at = now()
             INSERT outbox ('signup.promoted', {signupId, eventId})   -- E1, same transaction
COMMIT                                                     -- D2: cancel + promote are atomic
```

### `getMySignup(token)`
Signup status, waitlist position, and the event details. 404 if the token is unknown.

### Waitlist position (D3)
Computed on read: `count(*) of waitlisted signups for the event with id <= mine`. Nothing is stored, so when someone leaves, everyone behind moves up automatically (B3).

### `getEvent(id)`
Event details, `seatsLeft = capacity - confirmedCount`, `isPast`, attendees (names, `ORDER BY id`) and waitlist (names with position). Never returns emails (A3).

### `listUpcomingEvents()`
`starts_at > now() ORDER BY starts_at` (C3). Each item: id, title, startsAt, capacity, seatsLeft, waitlistCount.

---

## 3. API

All bodies are JSON. Errors: `{ "error": { "code": "...", "message": "..." } }`.

| Method | Path | Body | Success | Errors |
|---|---|---|---|---|
| GET | `/api/events` | | 200 list of upcoming events | |
| POST | `/api/events` | `{ title, startsAt, capacity }` | 201 `{ id }` | 400 VALIDATION_ERROR (incl. startsAt in the past) |
| GET | `/api/events/:id` | | 200 event + attendees + waitlist | 404 |
| POST | `/api/events/:id/signups` | `{ name, email }` | 201 `{ signupId, status, position, token }` | 400, 404, 409 ALREADY_SIGNED_UP, 409 EVENT_STARTED |
| POST | `/api/signups/lookup` | `{ token }` | 200 my signup | 404 |
| POST | `/api/signups/cancel` | `{ token }` | 200 `{ status: "cancelled", promoted: boolean }` | 404, 409 ALREADY_CANCELLED, 409 EVENT_STARTED |
| GET | `/api/health` | | 200 `{ ok: true }` | |

The token is always sent in the request body, never in a URL (A2).

**Validation (B6, zod):** title non-empty; startsAt valid ISO date-time in the future; capacity integer 1–1,000,000; name non-empty; email valid format. Strings are trimmed.

**Security headers:** `Referrer-Policy: no-referrer`; `Content-Security-Policy: default-src 'self'`; `X-Content-Type-Options: nosniff`. A small middleware, no extra dependency.

---

## 4. Pages (React, `react-router`)

| Route | Content |
|---|---|
| `/` | Upcoming events: title, id, date/time (browser time zone), seats left, waitlist count. Link "Create event". |
| `/events/new` | Form: title, date & time, capacity. On success go to the event page. |
| `/events/:id` | Details, seats left, attendee list, waitlist with positions, signup form (hidden if the event has started). After signup: result panel with "Confirmed" or "Waitlist position N", the **My signup link** with a copy button, and a warning that it is the only way to check or cancel. |
| `/my-signup#<token>` | Reads the token from `location.hash`, calls `/api/signups/lookup`. Shows status (confirmed / waitlist position N / cancelled) and event details. "Cancel my spot" → confirm step → `/api/signups/cancel`. |

Data is fetched on page load and after each action (E3).

---

## 5. Server layout

```
server/src/
├── index.ts            # load config, run migrations + seed, start listening
├── app.ts              # createApp(pool): express app (used by tests with Supertest)
├── config.ts           # reads and checks environment variables
├── routes.ts
├── validation.ts       # zod schemas
├── errors.ts           # AppError(code, status)
├── middleware/
│   ├── errorHandler.ts    # JSON error responses + API 404
│   └── securityHeaders.ts
├── db/
│   ├── transaction.ts  # withTransaction(fn) helper
│   ├── migrate.ts      # migration runner
│   └── seed.ts         # seed data (only when events table is empty)
├── services/
│   ├── events.ts
│   └── signups.ts
└── utils/token.ts      # createToken + hashToken
```

---

## 6. Seed data (F2)

Runs at startup only if `events` is empty. Dates are relative to now:
1. "Go meetup", in 7 days, capacity 10, 3 confirmed → seats available.
2. "React workshop", in 3 days, capacity 2, 2 confirmed + 2 waitlisted → full with a waitlist.
3. "Year-end party", 1 day ago, capacity 5, 2 confirmed → past event.

Seed signups get random tokens that are not printed (nobody needs to cancel them).

---

## 7. Tests (F3)

Vitest + Supertest against a real Postgres database `seats_test` (created by an init script in `docker-compose.yml`). Before each test: `TRUNCATE ... RESTART IDENTITY CASCADE`.

| Test | Proves |
|---|---|
| 20 concurrent signups for an event with capacity 5 | exactly 5 confirmed, 15 waitlisted with positions 1–15 (D1) |
| Confirmed attendee cancels | first waitlisted becomes confirmed, an outbox row exists, positions shift (D2, E1) |
| Waitlisted attendee cancels | nobody promoted, people behind move up one (B3) |
| Same email twice (different case/spaces), also concurrently | second gets 409, only one row (B1, D4) |
| Cancel then sign up again | new signup at the end of the waitlist; old token returns 409/404 (B2) |
| Signup or cancel on a past event | 409 EVENT_STARTED (B4) |
| Wrong token on cancel | 404, nothing changes (A2) |

---

## 8. Build plan (commits, ~3h budget)

| # | Commit | Est. |
|---|---|---|
| 1 | Scaffold Express + React + Postgres with docker compose (SETUP.md) | 15m |
| 2 | Migration runner + schema | 15m |
| 3 | `signUp` service + concurrency and duplicate tests | 30m |
| 4 | `cancel` + promotion + outbox, with tests | 30m |
| 5 | API routes, validation, error handling, security headers | 20m |
| 6 | Seed data | 10m |
| 7 | Web: event list, create event, event page + signup | 35m |
| 8 | Web: My signup page + cancel | 15m |
| 9 | README (assumptions, decisions, AI notes, time spent) | 15m |
|   | **Total** | **~3h05** |

If time runs short, cut from the UI polish (step 7), never from steps 3–4.
