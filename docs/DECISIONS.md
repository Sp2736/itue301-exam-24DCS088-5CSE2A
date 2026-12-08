# Decisions

- 2026-12-08: Aligned `/api/v1/auth/login` and `/api/v1/auth/register` response shapes to include top-level `token` and `user` (plus `data` on register) with `_id` so the React `useAuthForm` hook works without frontend changes.
- 2026-12-08: Used Node's built-in `node:test` runner for backend unit, integration, and security tests to stay strictly within `PROJECT.md` Allowed libs.
- 2026-12-08: Enforced `HS256` algorithm in `jwt.verify`, strict string/date validation in `validateAppointment`, and bounded cleanup in `rateLimiter`.
- 2026-12-08: Seeded 4 Indian doctors (2M/2F), 35 patients, and 150 appointments covering past history, active clinic day, future bookings, and cancelled-then-rebooked slot pairs via `SEED_PATIENT_PASSWORD`.
- 2026-12-08: Configured Mongoose connection pool (`maxPoolSize: 10`) using default server selection timeout for reliable MongoDB Atlas startup.
- 2026-12-08: Kept `main` (`v1.0.0`) strictly scoped to the core ITUE301 deliverables (M01-M07) and built Admin Extension modules A01-A10 on isolated `feature/admin-panel` with `DEMO_MODE` toggle so core booking/cache/event contracts remain intact.
- 2026-12-08: Implemented SHA-256 hashed refresh token rotation with reuse detection (`RefreshToken`, `User.tokenVersion`), atomic `slotLock` + partial unique slot index across booking and rescheduling, in-process `jobQueue`, pluggable `cacheAdapter` (`node` vs `redis-dummy`), and JSDoc `tsc --noEmit` without rewriting `.js`/`.jsx` sources to TypeScript.
- 2026-12-08: Tracked repository logs and architecture docs (`works/`, `docs/`, `COMMITS.txt`, `PROJECT.md`, sub-package `docs/` & `README.md`) on `feature/admin-panel` while keeping `agents/` templates and `*.env` credentials excluded locally.
- 2026-12-08: Expanded `backend/scripts/seed.js` on `feature/admin-panel` to 12 doctors (3 linked doctor accounts, 2 unavailable), 80 patients, 400 appointments (with `slotLock`, 14 showcase appointments for `aarav.sharma1@medislot.test`, and 24 today queue visits), 322 payments, and 213 notifications while keeping `main` (`v1.0.0`) at the core 4/35/150 seed dataset.
