# Seats: open questions & decisions

All decisions below are agreed (✅) and are treated as assumptions; MOVIQ was not asked.

This file feeds the "Assumptions" and "Key decisions & trade-offs" sections of the README.

---

## 0. What kind of app is this? ✅

**Seats is an attendance signup (RSVP) app.** It is neither a temporary hold nor a ticket booking.

- **Not a hold/reservation.** A hold is temporary and expires if it is not confirmed. The brief says that if there is room the attendee "is confirmed", so a signup is confirmed immediately and does not expire. It lasts until the attendee cancels.
- **Not a ticket booking.** There is no payment and no choice of a specific seat. "Seats" only means a number of places (the event capacity).
- **Waitlist promotion confirms immediately.** When a confirmed attendee cancels, the first person on the waitlist becomes confirmed automatically, with no "accept within X hours" offer step. This follows the brief's wording ("promoted automatically").

## A. Identity & permissions ✅

Each decision uses the same format: **Options → Chosen → Why → Trade-off → Later.**

### A1. Who can create events?
- **Options:**
  1. No login, anyone can create events.
  2. A single admin account configured in `.env`; only the admin creates events.
  3. User accounts (register/login, or SSO).
- **Chosen:** 1. No login, anyone can create an event. No admin account, no user accounts.
- **Why:** keeps the app simple within the 3-hour budget. Registration, login or SSO are not needed for the core signup/waitlist flow.
- **Trade-off:** events can be spammed, and no one can edit or moderate them.
- **Later:** an admin account configured in `.env`, and user login via Google sign-in, which is quicker and a better experience than asking people for an email and password. Creating events then requires login, which addresses spam: only logged-in users can create events, with per-user rate limiting.

### A2. How does an attendee prove a spot is theirs when cancelling?
- **Options:**
  1. Type the email used to sign up.
  2. A secret cancel link (token) shown after signup, saved by the user.
  3. The same token, also remembered by the browser (localStorage).
  4. A magic link sent by real email.
- **Chosen:** 2. Each signup gets a random secret token (only its hash is stored in the DB). After signup the attendee sees a cancel link and **saves it themselves** (copy/bookmark).
  - The token belongs to one signup, not to an email. Cancelling and signing up again issues a new token; the old one stops working.
  - Cancel page `/cancel#<token>` (became the "My signup" page in E2): reads the token from the URL fragment, shows the signup, and only cancels when the user clicks "Confirm cancel" (a `POST` with the token in the body). Opening the link alone never cancels, so link previews and crawlers can't trigger it. The fragment is not sent to the server, so the token stays out of request logs; pages use `Referrer-Policy: no-referrer`.
- **Why:** with no user login, possessing an unguessable token is the simplest safe proof. Option 1 lets anyone who knows an email cancel someone else's spot. Option 3 adds browser storage logic. Option 4 needs email delivery infrastructure.
- **Trade-off:** if the attendee loses the link, they cannot cancel, and no one can cancel for them.
- **Later:** remember the device's signups in localStorage so the event page shows a "Cancel my spot" button on the same device; with user login, a user can cancel any signup made with their account's email.

### A3. Does the public event page show emails?
- **Options:**
  1. Show names only.
  2. Show names and full emails.
  3. Show names and partially masked emails.
- **Chosen:** 1. Names only. No page or API returns attendee emails; emails are stored only to block duplicate signups.
- **Why:** avoids exposing personal data on a public page, and is the least work.
- **Trade-off:** two people with the same name can't be told apart, and someone can't easily check which email they used.
- **Later:** show a partially masked email (e.g. `t***@gmail.com`).

## B. Signup rules ✅

### B1. Can the same email sign up twice for the same event?
- **Options:**
  1. Block it: one email = one signup per event (confirmed or waitlisted). Emails compared after trim + lowercase.
  2. Allow it (one person holds several places).
  3. Block it silently: always answer "signup received" so no one can probe which emails signed up.
- **Chosen:** 1. One email can sign up once per event, and can sign up for many different events. A duplicate gets a clear error.
- **Why:** one place per person is the fair, expected rule; a clear error is the most understandable UX.
- **Trade-off:** the error reveals that an email has already signed up for that event (email enumeration). Acceptable here because names are already public.
- **Later:** if privacy matters more, switch to option 3 together with email confirmation.

### B2. Can someone sign up again after cancelling?
- **Options:**
  1. Yes, as a brand-new signup (end of the waitlist if full).
  2. No, not for the same event.
  3. Yes, and they get their old position back.
- **Chosen:** 1.
- **Why:** simple and fair: cancelling gives up the place, and nobody can jump the queue by cancelling and re-joining.
- **Trade-off:** someone who cancels by mistake loses their place.
- **Later:** an "undo cancel" window of a few minutes.

### B3. Can a waitlisted person leave the waitlist?
- **Options:**
  1. Yes, with the same cancel link.
  2. No, only confirmed attendees can cancel.
- **Chosen:** 1. Leaving the waitlist does not promote anyone to confirmed (no seat was freed), but everyone behind them moves up one position.
- **Why:** people's plans change while waiting too; keeping dead entries would make positions misleading.
- **Trade-off:** people behind move up a position but are not told; they only see it when they reload their link.
- **Later:** in two steps. Step 1: the "My signup" page polls every 5–10 seconds so the position updates without reloading. Step 2: Server-Sent Events (SSE) for instant updates on screen, plus an email when the position changes or they are promoted (via the outbox worker in E1).

### B4. What about events that have already started?
- **Options:**
  1. No signup and no cancel once the event time has passed; event time must be in the future at creation.
  2. No restriction.
  3. Block signup, still allow cancel.
- **Chosen:** 1.
- **Why:** signing up for or changing a past event has no meaning, and it avoids promotions after the event happened.
- **Trade-off:** "has started" uses the event start time only; there is no end time or signup deadline.
- **Later:** an optional signup deadline and end time.

### B5. Capacity limits?
- **Options:**
  1. Integer with a lower and upper bound.
  2. At least 1, no upper bound.
  3. Allow 0 (waitlist-only event).
- **Chosen:** 1. Integer from 1 to 1,000,000.
- **Why:** rejects nonsense values (0, negative, decimals) while leaving plenty of room.
- **Trade-off:** the waitlist has no limit, so it can grow far beyond any realistic chance of getting a seat.
- **Later:** cap the waitlist length, e.g. at 2× capacity; once reached, signups are refused with "event and waitlist are full".

### B6. Input validation?
- **Options:**
  1. Required fields + length limits + basic email format.
  2. As 1, plus verifying the email exists (send a code).
  3. Required fields + basic email format only.
- **Chosen:** 3. Two forms are validated: create event (title, date/time, capacity required) and signup (name required, email in a valid format). No min/max length rules.
- **Why:** enough to keep data usable; the time goes to the signup/waitlist logic.
- **Trade-off:** very long titles or names are accepted, and fake emails can sign up.
- **Later:** length limits, a request body size limit, and email verification.

## C. Editing, deleting & finding events ✅

### C1. Can events be edited or deleted?
- **Options:**
  1. No: once created, an event is fixed.
  2. The creator gets a secret "manage link" (token, like the cancel link) to edit or delete it.
  3. Anyone can edit.
- **Chosen:** 1.
- **Why:** the brief does not ask for editing, and with no login there is no safe owner to allow it (option 3 would let anyone change anyone's event).
- **Trade-off:** a typo or wrong capacity can't be fixed; the creator has to make a new event.
- **Later:** soft delete for events; then a TTL or a cleanup job that removes events about a year after they took place.

### C2. Changing capacity (only relevant once editing exists)
- **Options:**
  1. Increase promotes from the waitlist; decrease removes no one, it only stops new confirmations until the count drops.
  2. Capacity can't be reduced below the current confirmed count.
  3. Decrease moves the latest confirmed attendees back to the waitlist.
- **Chosen (for later):** 2. Increasing capacity promotes people from the waitlist automatically.
- **Why:** confirmed attendees have already been told they have a place; taking it away is not acceptable.
- **Trade-off:** an organizer who over-estimated capacity can't shrink it below the confirmed count.
- **Later:** this whole rule ships together with editing (C1).

### C3. How do attendees find events?
- **Options:**
  1. A home page listing upcoming events; click one to view it and sign up.
  2. No list, only a link shared by the creator.
- **Chosen:** 1. Each event shows its id (and date/time), and the event page URL uses the id, because titles can be duplicated.
- **Why:** the simplest way to reach an event without login or sharing tools, and convenient for reviewers testing the app.
- **Trade-off:** every event is public, and duplicate titles rely on id/date to tell them apart.
- **Later:** search/filter, pagination, private (link-only) events.

## D. Concurrency & correctness ✅

### D1. Two people take the last seat at the same time?
- **Options:**
  1. Pessimistic lock: signup runs in one transaction that locks the event row (`SELECT ... FOR UPDATE`) before counting seats.
  2. Optimistic lock: a version column on the event, retry on conflict.
  3. An in-memory mutex in the app.
  4. Do nothing and accept the risk.
- **Chosen:** 1. A concurrent test fires many signups at once and proves the confirmed count never exceeds capacity.
- **Why:** contention on the same event is the normal case here, not the exception: for popular or large events many people sign up at the same moment, and that is almost certain to happen. Pessimistic locking makes them queue briefly on one row and always gives a correct answer. Optimistic locking fits cases where conflicts are rare; under frequent conflicts it turns into many failed attempts and retries. An in-memory mutex only works with a single app instance, and option 4 can overbook.
- **Trade-off:** signups for the same event are serialized, so very high traffic on one event waits on that row lock. Signups for different events are not affected. Requires a database that supports row locks.
- **Later:** for extreme spikes, a queue or a seat counter in Redis in front of the DB.

### D2. Are cancel and promotion separate steps?
- **Options:**
  1. No: cancel + promoting the first waitlisted person happen in the same transaction, under the same event lock as D1.
  2. Cancel first, a background job promotes later.
- **Chosen:** 1.
- **Why:** there is never a moment where a seat is free while someone is waiting, and a newcomer can't grab the freed seat ahead of the waitlist.
- **Trade-off:** the cancel request does slightly more work.
- **Later:** —

### D3. How is waitlist order decided?
- **Options:**
  1. By auto-increment id (insertion order); position is computed on read, not stored.
  2. By `created_at` timestamp.
  3. A stored `position` column updated whenever someone leaves.
- **Chosen:** 1.
- **Why:** ids are unique and strictly increasing, so there are no ties (timestamps can collide). Computing position on read means nothing has to be renumbered when someone leaves.
- **Trade-off:** position is computed with a count query on each read; fine at this scale.
- **Later:** —

### D4. Where is the duplicate-email rule (B1) enforced?
- **Options:**
  1. In code and in the DB: a unique index on (event, normalized email) for active signups.
  2. In code only.
- **Chosen:** 1.
- **Why:** a code-only check can be bypassed by a double click or two simultaneous requests; the DB index is the final guarantee.
- **Trade-off:** none significant.
- **Later:** —

## E. Status & notifications ✅

### E1. How does a promoted attendee find out?
- **Options:**
  1. No real email. Opening their saved link shows "Confirmed". A notification record is written to an outbox table to mark where email would plug in.
  2. Send real email (locally via Mailpit in docker compose).
  3. Nothing; they find out only by opening the link.
- **Chosen:** 1. The outbox row is written in the same transaction as the promotion (D2), so a promotion and its notification can't get out of sync.
- **Why:** shows the notification design without building email delivery inside the 3 hours.
- **Trade-off:** promoted attendees are not actively told; they must check their link.
- **Later:** a worker that reads the outbox and sends email (Mailpit locally, a real provider in production).

### E2. What does the saved link show?
- **Options:**
  1. A "My signup" page: status (confirmed / waitlist position N / cancelled), event details, and a cancel button.
  2. Only a cancel page, no status.
- **Chosen:** 1. Page `/my-signup#<token>` (replaces the plain cancel page from A2; same token rules: token stays in the URL fragment and is sent to the API in the request body or a header, never in the URL; cancelling still needs an explicit "Confirm cancel" click).
- **Why:** the link is the attendee's only handle on their signup, so it should answer "where do I stand?" as well as let them cancel. It is also how promoted people see they are confirmed (E1).
- **Trade-off:** none significant.
- **Later:** —

### E3. How do the event page and waitlist positions update?
- **Options:**
  1. Fetch fresh data when the page opens and after signup/cancel; reload to see newer changes.
  2. Poll every few seconds.
  3. Realtime via WebSocket/SSE.
- **Chosen:** 1.
- **Why:** simplest, and correctness lives on the server anyway: every signup/cancel is checked against the current DB state, so a stale page can't overbook.
- **Trade-off:** seat counts and positions on an open page can be out of date until reload.
- **Later:** same two steps as B3: first polling every 5–10 seconds, then SSE for instant updates together with email notifications.

## F. Scope & delivery ✅

### F1. Time zones?
- **Options:**
  1. Store UTC, display in the viewer's browser time zone.
  2. One fixed time zone (Vietnam).
  3. Each event stores its own time zone.
- **Chosen:** 1.
- **Why:** standard and simple; correct for viewers anywhere.
- **Trade-off:** an event's time is shown in the viewer's zone, not the venue's; for an in-person event in another country that can confuse.
- **Later:** a per-event time zone (option 3).

### F2. How is the app run?
- **Options:**
  1. `docker compose up` (app + DB), with migrations and seed data applied automatically.
  2. Deploy publicly and send a link.
  3. Both.
- **Chosen:** 1. Seed data: one event with free seats, one full event with a waitlist, one past event.
- **Why:** reviewers can run it with one command and immediately see every state (free, full + waitlist, past).
- **Trade-off:** reviewers need Docker installed.
- **Later:** a public deployment.

### F3. Where do tests focus?
- **Options:**
  1. Business-logic tests against a real DB.
  2. As 1, plus end-to-end UI tests.
  3. Unit tests with mocks, no DB.
- **Chosen:** 1. Cases: concurrent signups for the last seat (D1), cancel promotes the first waitlisted person (D2), leaving the waitlist moves everyone behind up one (B3), duplicate email blocked (B1/D4), past events blocked (B4).
- **Why:** these are the rules where a bug means overbooking or someone losing their place, and the locking/unique-index guarantees only exist in a real DB; mocks would test nothing that matters.
- **Trade-off:** no UI tests; tests need a DB running (via docker compose).
- **Later:** a few end-to-end tests for the signup and cancel flows.

### F4. Extra feature if time allows?
- **Options:**
  1. Decide after the core is done.
  2. Commit to one now.
  3. None.
- **Chosen:** 1. Candidates: email delivery via Mailpit from the outbox (E1), localStorage for a ready "Cancel my spot" button (A2), masked emails (A3).
- **Why:** the brief values a small, working, well-judged result over features; only add one if the core is solid.
- **Trade-off:** —
- **Later:** —

## S. Tech stack ✅

| Layer | Options | Chosen | Why |
|---|---|---|---|
| Backend | Go; Node/TypeScript (Express); Next.js full-stack | **Node.js + TypeScript + Express 5** | The author's choice; Express 5 handles errors thrown in async handlers. |
| Database | PostgreSQL; MySQL; SQLite | **PostgreSQL** | Row locks (`SELECT ... FOR UPDATE`) for D1 and partial unique indexes on a normalized email for D4. SQLite has no row locks. |
| DB access | `pg` + hand-written SQL; Kysely; Prisma | **`pg` (node-postgres) + hand-written SQL** | Transactions and locks are visible in the code and easy to review. Prisma would need raw SQL for `FOR UPDATE` and can't declare the partial unique index in its schema. |
| Validation | — | **zod** | One schema per form (create event, signup) for B6. |
| Frontend | React + Vite + TS; Next.js; server-rendered HTML + htmx | **React + Vite + TypeScript**, built to static files served by Express | One app container, no separate web server. |
| Run | 2 containers; 3 containers (api, web/nginx, db) | **`docker compose up` with 2 containers: `postgres` + `app`** | Migrations and seed run automatically on app start (F2). |
| Tests | Vitest + Supertest on real Postgres; Jest; mocks only | **Vitest + Supertest against real Postgres** | The guarantees under test (locks, unique index) only exist in a real DB (F3). |
