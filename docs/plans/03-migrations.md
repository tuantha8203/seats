# Task 03 · Migration runner + schema

Phase 2: Backend · Estimate ~10m

- **Goal:** schema from SPEC §1 is created automatically at startup.
- **Files:** `server/src/migrate.ts`, `server/migrations/001_init.sql`, call from `index.ts`.
- **Tests first:** running migrations twice applies `001_init.sql` once; tables `events`, `signups`, `outbox` exist; inserting two active signups with the same normalized email for one event fails.
- **Check:** restart the app; `schema_migrations` has one row.
- **Commit:** `feat(db): add migration runner and initial schema`
