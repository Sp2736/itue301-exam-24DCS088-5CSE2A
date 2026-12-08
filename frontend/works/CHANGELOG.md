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

## DESIGN-NEUMORPHISM — Soft Teal-Grey Clinical UI (`design/neumorphism`)
- Restyled `tokens.css`, `base.css`, `layout.css`, and `ui.css` around `#e4ebea` clay surfaces, top-left lighting, raised/inset/flat depth states, verified WCAG AA contrast pairs, two-part teal focus rings, and 40% mobile shadow scaling (`<640px`).
- Added pure-SVG `BrandMark.jsx` and outline `Icon.jsx` primitives, `Skip to content` keyboard link, drawer/modal animations, card-grid `Skeleton`, segmented login/visit controls, time-slot chips with arrow-key navigation, inset fee/status panels, filter toolbar clear button, quiet cancelled cards, and Doctor Panel summary tiles.
- Build passes (`200.33 kB` main JS, `21.34 kB` CSS, `5.05 kB` `DoctorPanel`, `23.59 kB` `AdminPanel`); `tsc --noEmit` PASS; `frontend/tests/frontend.test.mjs` 6/6 PASS.

## Site Icon & Manifest Assets (`feature/admin-panel`)
- Moved and resized `icon.png` into `frontend/public/` (`favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon.png` 512px) alongside `site.webmanifest`.
- Wired `<link rel="icon">`, `<link rel="apple-touch-icon">`, `<link rel="manifest">`, and `theme-color` in `frontend/index.html`, and updated `BrandMark.jsx` + `.brand-mark` CSS.
