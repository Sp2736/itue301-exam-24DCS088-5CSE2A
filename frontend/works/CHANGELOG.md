# CHANGELOG

## FRONTEND-00 — boilerplate
- Vite + React Router scaffold, plain JS (.jsx), only allowed libs.
- Tokens, shared UI (9 components), Shell/Nav/Footer/404/ErrorBoundary.
- Module registry `lib/modules.js`; api client with `VITE_USE_MOCKS`.
- Stubs for M01, M03, M04, M05 with loading/empty/error states.
- Docs: API-CONTRACT.md, MODULES.md. Build passes (main bundle 181.9 kB, DoctorPanel chunk 0.29 kB).

## FRONTEND-01..05 — completed modules & tests
- Implemented `DoctorPanel` (forward-only status updates + doctor availability toggle).
- Normalized `VITE_API_URL` in `request.js`, guarded doctor role on `MyAppointmentsPage`, and fixed mobile nav drawer wrapping in `layout.css`.
- Added unit tests in `frontend/tests/frontend.test.mjs` (6/6 PASS) and JSDoc/file headers across all 33 `src/` files.
- Final build: main bundle `182.04 kB` (gzip `59.62 kB`), lazy `DoctorPanel` chunk `2.37 kB` (gzip `1.12 kB`).

## A01..A10 — Admin Extension (`feature/admin-panel`)
- Added silent refresh-token retry in `src/utils/apiFetch.js`, `/forgot-password`, `/reset-password/:token`, `/notifications` inbox with unread badge, appointment rescheduling modal, and dummy payment flow.
- Added lazy-loaded `AdminPanel` (`/admin/*`) covering users, doctors (+ user linking), appointments, notifications, dummy payments/refunds, KPI overview, and system/cache monitor.
- Added `npm run typecheck` (`tsc --noEmit` over JSDoc) and production nginx Dockerfile.
- Final build on `feature/admin-panel`: main bundle `194.56 kB` (gzip `62.88 kB`), `DoctorPanel` `3.96 kB` (gzip `1.58 kB`), `AdminPanel` `23.58 kB` (gzip `5.95 kB`); `frontend/tests/frontend.test.mjs` 6/6 PASS.
