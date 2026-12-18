# Seats

A small event signup app: organizers create events with a limited number of seats, attendees sign up, and when an event is full new attendees join a waitlist. When a confirmed attendee cancels, the first person on the waitlist is promoted automatically.

- Part 1 answers: [`ANSWERS.md`](ANSWERS.md)
- Every decision with its options, trade-off and follow-up: [`DECISIONS.md`](DECISIONS.md)
- Implementation spec and the task-by-task build plan: [`docs/SPEC.md`](docs/SPEC.md), [`docs/plans/`](docs/plans/)

**Stack:** Node.js + TypeScript + Express 5, PostgreSQL 17 (`pg`, hand-written SQL), zod, React + Vite + TypeScript, Vitest + Supertest. Docker Compose for running.

---

## Run it

Requires Docker.

```bash
docker compose up --build
```

Open http://localhost:3000. Migrations and seed data run automatically on startup. No `.env` is needed to run.

The seed creates three events relative to the current time, so every state is visible right away:

| Event | State |
|---|---|
| React workshop | Full (2 seats), 2 people on the waitlist |
| Go meetup | 7 of 10 seats left |
| Year-end party | Already started (only reachable at `/events/3`), signup and cancel are closed |

## Try it in the browser

With the app running, these steps go through the main flow at http://localhost:3000:

| # | Do this | You should see |
|---|---|---|
| 1 | Create an event with a future date and **capacity 1** | The event page, marked "Open", with 1 of 1 seats left |
| 2 | Sign up person A, then copy A's private link | "You're confirmed!", and the event is now "Full" |
| 3 | Click "Sign up someone else" and enter A's email again | "This email is already signed up for this event." |
| 4 | Sign up person B with a different email, then copy B's private link | "You're on the waitlist, position 1" |
| 5 | Open A's link, click "Cancel my spot", then "Yes, cancel" | A's signup is "Cancelled" |
| 6 | Open B's link (reload it if it was already open) | B is now "Confirmed" |
| 7 | Open the seeded past event, `/events/3` on a fresh database | "Past event", with no signup form |

Each private link is shown only once, so copy it before moving on.

## Run the tests

Tests run against a real Postgres database (`seats_test`, created by the compose init script).

```bash
cp .env.example .env
docker compose up -d --wait db
cd server && npm ci && npm test
```

## Develop

```bash
docker compose up -d --wait db
cd server && npm run dev      # API on :3000, reads ../.env
cd web && npm run dev         # UI on :5173, /api is proxied to :3000
```

---

## How it works

**Signup** runs in one transaction that locks the event row (`SELECT ... FOR UPDATE`), counts confirmed attendees, and inserts the signup as `confirmed` or `waitlisted`. Concurrent signups for the same event queue on that lock, so the event can never be overbooked.

**Cancel** locks the same event row, re-reads the signup under the lock, marks it cancelled and, if it was confirmed, promotes the oldest waitlisted signup and writes a `signup.promoted` row to an `outbox` table, all in the same transaction.

**Identity without accounts.** Each signup gets a random 256-bit token, returned once. Only its SHA-256 hash is stored. The attendee's private link is `/my-signup#<token>`: the token sits in the URL fragment, so the browser never sends it in a request line, and the page sends it to the API in a POST body. Opening the link only shows the signup, cancelling needs an explicit confirmation click.

**Waitlist position** is computed on read (waitlisted signups with a lower id), never stored, so when someone leaves everyone behind moves up without renumbering.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/events` | Upcoming events with seats left and waitlist size |
| POST | `/api/events` | Create an event `{ title, startsAt, capacity }` |
| GET | `/api/events/:id` | Event details, attendee names, waitlist with positions |
| POST | `/api/events/:id/signups` | Sign up `{ name, email }`, returns status, position and the private token |
| POST | `/api/signups/lookup` | `{ token }` → my signup's status, position and event |
| POST | `/api/signups/cancel` | `{ token }` → cancel, promotes the next person if a seat was freed |

---

## Assumptions

Full reasoning for each is in [`DECISIONS.md`](DECISIONS.md).

- **This is an attendance signup (RSVP), not a hold or a ticket booking.** A signup with free seats is confirmed immediately and does not expire. There is no payment and no seat selection: "seats" is just the capacity.
- **Promotion confirms immediately.** The first waitlisted person becomes confirmed with no "accept within X hours" step.
- **No login.** Anyone can create an event, attendees prove a signup is theirs with the private link.
- **One active signup per email per event**, compared after trimming and lowercasing. The same email can sign up for other events, and can sign up again after cancelling (as a new signup, at the end of the queue).
- **A waitlisted person can leave the waitlist.** That does not promote anyone, the people behind them move up one place.
- **Once an event has started**, signups and cancellations are closed. New events must be in the future.
- **Capacity** is an integer from 1 to 1,000,000. Validation is basic: required fields and a valid email format.
- **Events can't be edited or deleted** after creation.
- **Times are stored in UTC** and shown in the viewer's browser time zone.
- **Public pages show names only.** Emails are stored to detect duplicates and are never returned by the API.
- **No real email is sent.** Promotions are recorded in an outbox table, and the attendee sees the new status when they open their link.

## Key decisions and trade-offs

| Decision | Why | Trade-off |
|---|---|---|
| No login, anyone can create events | Keeps the 3 hours on the signup/waitlist logic the brief is about | Events can be spammed, and nobody can edit or moderate them |
| Private link with a secret token instead of "cancel by email" | Cancelling by email would let anyone who knows an address cancel someone else's spot. Real magic-link emails need delivery infrastructure | If the attendee loses the link they cannot cancel, and nobody can cancel for them |
| Pessimistic locking (`FOR UPDATE` on the event row) | Contention on the same event is the normal case for popular events, not the exception. Optimistic locking suits rare conflicts and would turn into retry storms here | Signups for one event are serialized. Different events are unaffected |
| Unique index on `(event_id, email_normalized)` for active signups | A code-only duplicate check can be beaten by a double click or two parallel requests | None significant |
| Cancel + promote + outbox in one transaction | There is never a moment where a seat is free while someone is waiting, and a promotion can't be lost | Cancel does slightly more work |
| Token hashed with SHA-256, not bcrypt | A 256-bit random token can't be brute-forced, so a fast hash is enough and allows an indexed lookup | None for random tokens (it would be wrong for passwords) |
| Two layers: `routes.ts` + `services/` with SQL inside the services | The transaction boundary (lock, count, insert, promote) stays in one readable function | No repository abstraction to swap the database |
| Data refreshed on page load and after each action | Simple, and correctness lives on the server anyway | An open page can show stale counts until reload |

## Tests, and why these

The tests are API-level (Supertest) against a real Postgres database, because the guarantees that matter (row locks, the unique index, transactions) only exist in a real database. Mocks would test nothing important.

| Test | Why it matters |
|---|---|
| 20 concurrent signups for 5 seats → exactly 5 confirmed, waitlist positions 1–15 | The core promise: no overbooking under contention. **Checked that it fails without the lock:** with `FOR UPDATE` removed, 9 to 11 people were confirmed for 5 seats |
| Same email sent 5 times in parallel → one 201, four 409 | Duplicates can't slip through a race |
| Confirmed cancel promotes the first waitlisted person, writes the outbox row, shifts positions | The automatic promotion the brief asks for |
| Waitlisted cancel promotes nobody, people behind move up | The opposite case, easy to get wrong |
| Same token cancelled twice at the same time → one 200, one 409, only one promotion | Re-reading the signup under the lock prevents a double promotion |
| Cancel then sign up again → new token, end of the waitlist, old token dead | Nobody can jump the queue by re-joining |
| Past events reject signup and cancel; wrong token → 404, nothing changes | Rules at the edges |
| Validation, 404s, no email in any public response, only the token hash stored | Input handling and privacy |

57 tests in total. There are no automated UI tests: each frontend step was checked by hand in the browser.

## Not done, and what I would do next

- **Accounts:** an admin configured in `.env`, Google sign-in for users, login required to create events, per-user rate limiting.
- **Remember signups on the device** (localStorage) so the event page shows "Cancel my spot" without the link.
- **Notifications:** a worker that reads the outbox and sends emails. Live updates in two steps: polling every 5–10 s, then Server-Sent Events together with email.
- **Editing events:** increasing capacity promotes from the waitlist; capacity can't go below the confirmed count, because confirmed people have been told they have a place.
- Soft delete for events, then cleanup of events about a year after they happened.
- Cap the waitlist (e.g. 2× capacity). Show a masked email (`t***@gmail.com`) so people can tell which address they used.
- Length limits, a request body size limit, email verification, friendlier validation messages.
- A per-event time zone, a signup deadline, end-to-end UI tests, a public deployment.

No extra feature was added: the brief values a small, solid result, and the time went to correctness and tests.

## Time spent

| Phase | Time |
|---|---|
| Clarifying the brief and agreeing every decision ([`DECISIONS.md`](DECISIONS.md)), spec and plan | ~1h30 |
| Building (backend, frontend, tests, fresh-clone check) | ~1h15 |
| README | ~15m |
| **Total** | **~3h** |

## AI usage notes

I used an AI assistant throughout: to list the open questions in the brief, draft the decisions, spec and plan, and write code task by task. I reviewed and ran every step myself before committing. Moments where I rejected or changed what it produced:

1. **Simplifying identity.** The AI's first proposal for cancelling was a token kept in `localStorage`, plus a long comparison with an HttpOnly cookie. Building browser storage logic didn't fit a 3-hour budget, so I cut it to the simplest safe version: the attendee saves their private link themselves. `localStorage` moved to "what's next".
2. **Smaller, verifiable tasks.** The AI produced one long plan with a few large steps. I had it split into one file per task, each small enough to be tested, run by hand and committed on its own. That is why the commit history follows the plan, with failing tests written before the code for each backend task.
3. **Keeping scope down.** The AI kept suggesting extras: an admin "cancel on behalf of" button, an "add to calendar" file, structured logging and metrics, length limits. I turned them down to keep the scope to what the brief asks for and put the useful ones under "What I would do next".

**What I didn't trust and checked myself:**
- **The concurrency guarantee.** A green concurrency test proves nothing if it would also pass without the lock. I removed `FOR UPDATE` and re-ran it: it failed with 9–11 confirmed for 5 seats, then passed again once the lock was back.
- **Every task by hand**, with `curl` for the API and in the browser for the UI, after the tests passed: confirmed vs waitlisted, duplicate email, promotion after cancel, past events, unknown ids.
- **That the token never appears in a URL** sent to the server, and that public responses never contain an email (also covered by tests).
- **A fresh clone.** I cloned the repo into an empty folder and ran `docker compose up --build` with no `.env`, to make sure nothing depended on my machine.
