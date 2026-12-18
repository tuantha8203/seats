# Task 10 · Cancel + automatic promotion

Phase 2: Backend · Estimate ~25m

- **Goal:** `POST /api/signups/cancel { token }` as in SPEC §2.
- **Tests first:**
  - confirmed cancels → first waitlisted becomes confirmed, an outbox `signup.promoted` row exists, remaining positions shift up;
  - waitlisted cancels → nobody promoted, people behind move up one;
  - cancelling twice → 409 `ALREADY_CANCELLED`, and the same token cancelled twice concurrently promotes only one person;
  - past event → 409 `EVENT_STARTED`;
  - wrong token → 404, nothing changes;
  - cancel then sign up again with the same email → new token, end of waitlist; old token → 409.
- **Check:** on the capacity-2 event from task 07, cancel a confirmed person and view the event.
- **Commit:** `feat(signups): cancel and promote first waitlisted attendee`
