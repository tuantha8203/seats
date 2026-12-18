# CLAUDE.md

## 1. Start the project

Whole app on http://localhost:3000 (needs only Docker, no `.env`; migrations and demo data run on startup):

```bash
docker compose up --build
```

Development, with the dev servers outside Docker:

```bash
cp .env.example .env
docker compose up -d --wait db
cd server && npm ci && npm run dev   # API on :3000
cd web && npm ci && npm run dev      # UI on :5173, proxies /api to :3000
```

## 2. Test the project

### In the browser

With the app running, go through the main flow at http://localhost:3000. `web/` has no automated tests, so use this to check UI changes.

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

## 3. Answers and decisions

### Part 1: Written answers

[ANSWERS.md](ANSWERS.md) contains the author's answers to the Part 1 written questions: unclear requirements, risky AI-generated code, shipping fast, and keeping quality high with AI. They describe the author's own experience, so don't add or change facts in them without asking.

### Part 2: Decisions and assumptions

[DECISIONS.md](DECISIONS.md) contains the author's decisions and assumptions, each with options, reasoning, trade-off and what comes later. Codes in comments and test names such as `(D1)` or `(B3)` refer to its sections; read the matching one before changing that behavior.

| Section | Covers |
|---|---|
| 0 | What the app is: an RSVP, not a temporary hold or ticket booking |
| A | No login, private cancel links, email privacy |
| B | Signup rules: duplicates, re-signup, leaving the waitlist, past events, capacity, validation |
| C | Events can't be edited or deleted; how attendees find them |
| D | Locking, promotion, waitlist order, duplicate enforcement |
| E | Outbox, "My signup" page, data refresh |
| F, S | Time zones, running, test focus, tech stack |

## 4. Stack

| Layer | Choice |
|---|---|
| Frontend | React 19 + TypeScript, built with Vite; React Router; plain CSS with design tokens; `lucide-react` icons |
| Backend | Node.js + TypeScript + Express 5; zod for validation |
| Database | PostgreSQL 17, using `pg` with hand-written SQL (no ORM) |
| Tests | Vitest + Supertest against a real Postgres database |
| Run | Docker Compose with 2 containers: `db` and `app` (Express also serves the built frontend) |
