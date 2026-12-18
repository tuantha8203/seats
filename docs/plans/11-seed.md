# Task 11 · Seed data

Phase 2: Backend · Estimate ~10m

- **Goal:** three demo events from SPEC §6, only when `events` is empty.
- **Tests first:** seeding an empty DB creates 3 events with the expected states; running it again adds nothing.
- **Check:** `docker compose down -v && docker compose up --build`, `curl /api/events` shows the 2 upcoming ones.
- **Commit:** `feat(db): seed demo events`
