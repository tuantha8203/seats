# Task 08 · Prove concurrency safety

Phase 2: Backend · Estimate ~10m

- **Goal:** evidence for D1 and D4.
- **Tests first:** 20 concurrent signups on capacity 5 → exactly 5 confirmed, waitlist positions 1–15 with no gaps; 5 concurrent signups with the same email → one 201, four 409.
- **Sanity check:** temporarily remove `FOR UPDATE` and confirm the first test **fails**, then put it back. (Shows the test really catches overbooking; worth a line in AI_NOTES/README.)
- **Commit:** `test(signups): concurrent signups never exceed capacity`
