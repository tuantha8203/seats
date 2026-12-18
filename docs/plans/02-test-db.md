# Task 02 · Test database and harness

Phase 1: Setup · Estimate ~10m

- **Goal:** tests run against a real Postgres `seats_test`.
- **Files:** `db/init/01-test-db.sql` (`CREATE DATABASE seats_test;`) mounted into the db container at `/docker-entrypoint-initdb.d`; `server/vitest.config.ts` (`fileParallelism: false`); `server/test/helpers.ts` (pool on `TEST_DATABASE_URL`, `resetDb()` that truncates all tables); `TEST_DATABASE_URL` in `.env.example`.
- **Tests:** one smoke test: `select 1` on the test DB.
- **Check:** `docker compose down -v && docker compose up -d db`, then `npm test` is green.
- **Commit:** `test: add Postgres test database and Vitest setup`
