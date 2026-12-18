# Task 04 · App skeleton

Phase 2: Backend · Estimate ~10m

- **Goal:** shared plumbing every route uses.
- **Files:** `app.ts` (`createApp(pool)`), `db.ts` (`withTransaction`), `errors.ts` (`AppError` + JSON error middleware), security headers middleware.
- **Tests first:** `GET /api/health` → 200; unknown `/api/x` → 404 JSON `{error:{code:"NOT_FOUND"}}`; responses carry `Referrer-Policy: no-referrer` and the CSP header.
- **Check:** `curl -i localhost:3000/api/x`.
- **Commit:** `feat(api): add app skeleton, error handling and security headers`
