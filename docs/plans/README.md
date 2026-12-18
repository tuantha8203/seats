# Seats — Build plan

One file per task, done in order. Each task is one commit and ends in a state that **builds, passes its tests, and can be tried by hand**.
What to build is in [`docs/SPEC.md`](../SPEC.md); why is in [`DECISIONS.md`](../../DECISIONS.md) at the repo root. The project scaffold (`SETUP.md`) is already done.

## How every task is done

1. Write the listed tests first and watch them fail (backend tasks).
2. Implement until they pass. Run the whole suite: `cd server && npm test`.
3. Do the manual check.
4. Commit with the given message.
5. If the AI tool suggested something you rejected or fixed, write one line in `docs/AI_NOTES.md` (create it the first time; feeds README deliverable 4).

Start the timer at task 01. Write down the end time of each task in the table at the bottom.

---

## Tasks

| # | Phase | Task | Est. | File |
|---|---|---|---|---|
| 01 | 1. Setup | Add spec and plan | ~2m | [01-docs.md](01-docs.md) |
| 02 | 1. Setup | Test database and harness | ~10m | [02-test-db.md](02-test-db.md) |
| 03 | 2. Backend | Migration runner + schema | ~10m | [03-migrations.md](03-migrations.md) |
| 04 | 2. Backend | App skeleton | ~10m | [04-app-skeleton.md](04-app-skeleton.md) |
| 05 | 2. Backend | Create and view an event | ~15m | [05-create-view-event.md](05-create-view-event.md) |
| 06 | 2. Backend | List upcoming events | ~5m | [06-list-events.md](06-list-events.md) |
| 07 | 2. Backend | Sign up | ~15m | [07-signup.md](07-signup.md) |
| 08 | 2. Backend | Prove concurrency safety | ~10m | [08-concurrency-tests.md](08-concurrency-tests.md) |
| 09 | 2. Backend | My signup lookup | ~5m | [09-signup-lookup.md](09-signup-lookup.md) |
| 10 | 2. Backend | Cancel + automatic promotion | ~25m | [10-cancel-promote.md](10-cancel-promote.md) |
| 11 | 2. Backend | Seed data | ~10m | [11-seed.md](11-seed.md) |
| 12 | 3. Frontend | Routing, API client, events list | ~10m | [12-web-events-list.md](12-web-events-list.md) |
| 13 | 3. Frontend | Create event page | ~10m | [13-web-create-event.md](13-web-create-event.md) |
| 14 | 3. Frontend | Event page + signup | ~20m | [14-web-event-page.md](14-web-event-page.md) |
| 15 | 3. Frontend | My signup page + cancel | ~15m | [15-web-my-signup.md](15-web-my-signup.md) |
| 16 | 4. Wrap up | Full run from scratch | ~5m | [16-full-run.md](16-full-run.md) |
| 17 | 4. Wrap up | README | ~15m | [17-readme.md](17-readme.md) |

## Time budget

Estimates add up to **~3h10**, slightly over the 3h limit. If behind, cut in this order: styling in tasks 12–15, task 06 (list page can call it later), task 11 tests (keep the seed itself). Never cut tasks 07, 08, 10.

| Task | Planned | Finished at |
|---|---|---|
| 01–02 | 12m | |
| 03–06 | 40m | |
| 07–11 | 65m | |
| 12–15 | 55m | |
| 16–17 | 20m | |
