# Task 07 · Sign up

Phase 2: Backend · Estimate ~15m

- **Goal:** `POST /api/events/:id/signups` with the locked transaction from SPEC §2.
- **Tests first:** room → `confirmed`, no position; full → `waitlisted` with position 1, 2…; response includes a token; same email with different case/spaces → 409 `ALREADY_SIGNED_UP`; past event → 409 `EVENT_STARTED`; `GET /api/events/:id` lists names, **no emails anywhere in the response**; DB stores only the token hash.
- **Check:** sign up 3 people on a capacity-2 event with `curl`, view the event.
- **Commit:** `feat(signups): sign up with confirmation or waitlist`
