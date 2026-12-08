# Changelog

### CHG-001 | 2026-12-08 13:45 | agent: BACKEND-06 | module: M06 | branch: master
What: Implemented M06 node-cache (`doctors:all`, 60s TTL, `X-Cache: MISS|HIT`, invalidation on `PATCH /doctors/:id`) and EventEmitter async reminder (`events/appointmentEvents.js`, `listeners/reminderListener.js`).   Why: Complete M06 caching and non-blocking booking reminder requirements.
Files: backend/config/cache.js, backend/events/appointmentEvents.js, backend/listeners/reminderListener.js, backend/services/doctorService.js, backend/routes/doctors.js, backend/services/appointmentService.js, backend/server.js   Commit: pending
Verify: lint ✓ test 12/12 ✓   Contract changes: X-Cache header + async reminder active

### CHG-002 | 2026-12-08 13:45 | agent: SECURITY/SCALABLE | module: M01-M06 | branch: master
What: Aligned auth response shapes (`{token, user}` + `_id`) with frontend, enforced `HS256` in `authGuard`, added strict type/date checks in `authService` and `validateAppointment`, added security headers, auth rate limiter, bounded rateLimiter map cleanup, and DB pool cap.   Why: Harden against alg:none, NoSQL injection, and contract drift.
Files: backend/app.js, backend/config/db.js, backend/middleware/authGuard.js, backend/middleware/errorHandler.js, backend/middleware/validateAppointment.js, backend/routes/auth.js, backend/services/authService.js, backend/utils/rateLimiter.js   Commit: pending
Verify: lint ✓ test 12/12 ✓   Contract changes: Auth responses expose top-level token and user; 400 returns both messages and errors

### CHG-003 | 2026-12-08 13:52 | agent: FRONTEND-05 | module: M01-M05 | branch: main
What: Completed DoctorPanel (forward-only status progression + doctor availability toggle), normalized request base URL, guarded doctor role on MyAppointmentsPage, fixed mobile nav drawer wrapping, removed empty duplicate dirs and important.txt, added frontend tests, and created minimal initial commit 7033ced.   Why: Complete React+Vite frontend implementation and establish clean initial git commit.
Files: frontend/.env.example, frontend/package.json, frontend/src/lib/api/request.js, frontend/src/modules/appointments/useDoctors.js, frontend/src/modules/appointments/useMyAppointments.js, frontend/src/modules/appointments/MyAppointmentsPage.jsx, frontend/src/modules/doctor/DoctorPanel.jsx, frontend/src/styles/layout.css, frontend/tests/frontend.test.mjs   Commit: 7033ced "chore: initialize project directory structure"
Verify: build ✓ test 6/6 ✓   Contract changes: none

### CHG-004 | 2026-12-08 14:21 | agent: DOCUMENTATIONS | module: M01-M07 | branch: main
What: Added concise file headers and JSDoc/route comments across all 60 backend and frontend source files, synced root docs/API-CONTRACT.md, docs/DECISIONS.md, .env.example, and updated README.md run steps and measured cache/bundle tables.   Why: Satisfy DOCUMENTATIONS.md quality bar across the entire repository.
Files: backend/**, frontend/src/**, docs/API-CONTRACT.md, docs/DECISIONS.md, .env.example, README.md   Commit: pending
Verify: headers 60/60 ✓ lint ✓ build ✓ test 18/18 ✓   Contract changes: none

### CHG-005 | 08-12-26 02:25 PM | agent: SECURITY/SCALABLE | module: M01-M06 | branch: main
What: Added CSP header (`default-src 'none'; frame-ancestors 'none'`), register input length caps (name<=100, email<=254, password 6-128), malformed JSON normalization (`Invalid JSON payload`), and regression tests; ran load + DB EXPLAIN benchmarks.   Why: Complete SECURITY.md and SCALABLE.md verification passes.
Scalability: /health seqP95 4.86 ms concP95 18.42 ms (0 err); GET /doctors (cached) seqP95 2.31 ms concP95 18.38 ms (0 err); GET /appointments/my (remote Atlas) seqP95 289.6 ms concP95 1053.51 ms (0 err, 2 remote Atlas RTTs across maxPoolSize 10); DB EXPLAIN clashCheck IXSCAN (0 docs), myAppts IXSCAN (5 docs), userEmail unique index (1 doc); FE chunks index 182.04 kB, DoctorPanel 2.37 kB, css 7.23 kB.
Files: backend/app.js, backend/services/authService.js, backend/middleware/errorHandler.js, backend/tests/integration-security.test.js   Commit: pending
Verify: lint ✓ build ✓ test 18/18 ✓   Contract changes: none

### CHG-006 | 08-12-26 02:55 PM | agent: SITE-BREAKER-FIXER | module: M03 | branch: fix/security-race-condition
What: Executed all 12 red-team attack classes; fixed concurrent double-booking race condition with MongoDB partial unique index + 409 mapping, synced Atlas indexes, and merged `chore/seed-and-docs` + `fix/security-race-condition` into `main` with tag `v1.0.0`.   Why: Eliminate race-condition double booking and complete VERSION-CONTROL workflow.
Files: backend/models/Appointment.js, backend/middleware/errorHandler.js, backend/scripts/seed.js, backend/tests/unit.test.js   Commit: da945de "fix(m03-booking): enforce partial unique slot index to block race condition"
Verify: lint ✓ build ✓ test 18/18 ✓ race retest [201, 409] ✓   Contract changes: none

### CHG-007 | 08-12-26 02:59 PM | agent: TESTING | module: M01-M06 | branch: chore/e2e-smoke
What: Added black-box post-merge E2E smoke and contract verification script (`tests/e2e/smoke.mjs`), ran it against built Vite preview (`4173`) + live Atlas-backed server (`5055`), cleaned up smoke record, and merged into `main` (`v1.0.0`).   Why: Complete TESTING.md §B post-merge gate end-to-end.
Files: tests/e2e/smoke.mjs   Commit: ef0a985 "test(e2e): add post-merge smoke and contract verification suite"
Verify: lint ✓ build ✓ unit+int 18/18 ✓ e2e smoke ✓   Contract changes: none

### CHG-008 | 08-12-26 02:34 PM | agent: MAINTAIN-WORKS | module: M01-M07 | branch: main
What: Linked finalized git commit hashes for earlier pending entries: M06 (`5c3ec48` -> `6a6c8cb`), security/scalable (`4f74058` -> `452d810`), FE completion (`7778858` -> `0d20f65`), docs (`5743741` -> `2d8115f`).   Why: Keep `/works/CHANGELOG.md` 100% traceable to `COMMITS.txt` and `git log`.
Corrects: CHG-001, CHG-002, CHG-003, CHG-004, CHG-005
Verify: cross-check ✓ git status clean ✓   Contract changes: none

### CHG-009 | 08-12-26 03:28 PM | agent: ADMIN-PANEL | module: A01-A10 | branch: feature/admin-panel
What: Implemented complete Admin Extension (A01-A10) on isolated `feature/admin-panel` branch (`admin/A01-foundation` through `admin/A10-docs`): admin panel UI, refresh token rotation & password reset, user/doctor management & doctor-user linking, reschedule + `slotLock`, notification queue & dummy SMS/email, dummy payments & refunds, dashboard stats & `redis-dummy` / multi-instance simulation, JSDoc `tsc --noEmit`, Dockerfiles/compose, CI workflow, and viva sheet.   Why: Deliver full ADMIN-PANEL extension while keeping `main` clean for exam grading.
Files: backend/**, frontend/**, docker-compose.yml, .github/workflows/ci.yml, README.md, .env.example   Commit: 38f20f6 "chore(a07-payments): remove duplicate appointmentId index option"
Verify: lint ✓ typecheck (BE+FE) ✓ build ✓ unit+int 28/28 ✓ DEMO_MODE=false E2E regression ✓   Contract changes: /api/v1/admin/*, /api/v1/doctor/appointments, /api/v1/notifications/*, /api/v1/payments/*, /api/v1/auth/{refresh,logout,forgot-password,reset-password}, /api/v1/appointments/:id/reschedule

### CHG-010 | 08-12-26 03:05 PM | agent: MAINTAIN-WORKS/DOCUMENTATIONS | module: M01-M07, A01-A10 | branch: feature/admin-panel
What: Updated `README.md` (`43bf922`) for A01-A10 endpoints/layout/config/security, un-excluded project logs & docs in local `.git/info/exclude`, and synced `COMMITS.txt`, `works/`, `docs/`, `backend/docs/`, `frontend/docs/`, `frontend/works/`, and sub-package READMEs for repository transparency and context indexing.   Why: Commit complete project history, decisions, test reports, and security logs to GitHub alongside `main` (`v1.0.0`).
Corrects: CHG-009
Files: README.md, COMMITS.txt, PROJECT.md, works/**, docs/**, backend/docs/**, backend/README.md, frontend/docs/**, frontend/works/**, frontend/README.md   Commit: docs(logs): add tracked project logs, decisions, contracts, and commit history (on feature/admin-panel)
Verify: git status clean of secrets ✓ lint ✓ typecheck ✓ build ✓ tests 28/28 ✓   Contract changes: none

### CHG-011 | 08-12-26 03:20 PM | agent: DESIGN-NEUMORPHISM | module: UI/Visuals | branch: design/neumorphism
What: Implemented soft `#e4ebea` teal-grey neumorphism across tokens, base, layout, shared UI primitives, inline outline SVG `Icon`/`BrandMark`, accessible WCAG AA contrast ratios, two-part focus rings, segmented auth/visit controls, time-slot chips, inset fee/error/confirmation panels, card-grid skeletons, quiet cancelled cards, and responsive mobile drawer/40% shadow scaling.
Why: Give MediSlot one cohesive tactile clinical look while preserving all behaviour, routes, API logic, required fallback text, and <=150-line component budgets.
Files: frontend/src/App.jsx, frontend/src/components/DemoBanner.jsx, frontend/src/components/NotificationBell.jsx, frontend/src/components/layout/{Nav,NotFound,Shell}.jsx, frontend/src/components/ui/{BrandMark,Card,EmptyState,ErrorState,Icon,Input,Skeleton,Toast,index}.js(x), frontend/src/modules/appointments/{AppointmentCard,BookAppointmentPage,MyAppointmentsPage}.jsx, frontend/src/modules/auth/LoginPage.jsx, frontend/src/modules/doctor/DoctorPanel.jsx, frontend/src/pages/{ForgotPasswordPage,ResetPasswordPage}.jsx, frontend/src/styles/{base,layout,tokens,ui}.css   Commit: 2e2bf8a
Verify: lint ✓ typecheck (BE+FE) ✓ build (200.33 kB main, 21.34 kB css, 5.05 kB DoctorPanel, 23.59 kB AdminPanel) ✓ tests 28/28 ✓   Contract changes: none

### CHG-012 | 08-12-26 03:30 PM | agent: FRONTEND/ASSETS | module: UI/Branding | branch: feature/admin-panel
What: Placed resized site icon assets from root `icon.png` into `frontend/public/` (`favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon.png` 512px) plus `site.webmanifest`, linked them in `frontend/index.html`, wired `BrandMark.jsx` + `.brand-mark` to use `/icon-192.png`, bumped login mark size to 48px, and removed the stray root `icon.png`.   Why: Serve optimized site favicons, web-app manifest icons, and brand mark natively from Vite `public/` and nginx.
Files: frontend/public/{favicon-16x16,favicon-32x32,apple-touch-icon,icon-192,icon}.png, frontend/public/site.webmanifest, frontend/index.html, frontend/src/components/ui/BrandMark.jsx, frontend/src/modules/auth/LoginPage.jsx, frontend/src/styles/ui.css   Commit: 48f6a98
Verify: typecheck ✓ build (200.15 kB main, 21.45 kB css) ✓ FE test 6/6 ✓ preview HTTP 200 probe ✓   Contract changes: none

### CHG-013 | 08-12-26 03:35 PM | agent: BACKEND/SEED | module: M02, A01-A08 | branch: feature/admin-panel
What: Expanded `backend/scripts/seed.js` on `feature/admin-panel` to dump 12 doctors (3 linked doctor users, 2 unavailable), 80 patients (`aarav.sharma1@medislot.test` with 14 all-status/visitType showcase bookings), 400 appointments (with `slotLock`, 24 today visits, 7-day history trend, rebook pairs), 322 dummy `Payment` records (`paid`/`refunded`/`pending`/`failed`), and 213 multi-channel `Notification` records, then seeded live MongoDB Atlas cleanly.   Why: Populate every patient, doctor, notification, payment, and admin view with rich verifiable data across all collections.
Files: backend/scripts/seed.js, README.md, docs/DECISIONS.md   Commit: feature/admin-panel
Verify: lint ✓ typecheck ✓ unit+int 22/22 ✓ seed + seed:admin ✓ live API stats/patient/doctor check ✓   Contract changes: none
