# Vulnerabilities

### VULN-001 | 2026-12-08 | Severity: High | Status: Fixed
Where: backend/middleware/authGuard.js   Attack: JWT algorithm confusion / `alg: none` token   Impact: Potential auth bypass if library defaults allow unsigned tokens
Fix: Restricted `jwt.verify` to `{ algorithms: ['HS256'] }` (CHG-002)   Retest: BLOCKED on 2026-12-08 (unit.test.js)

### VULN-002 | 2026-12-08 | Severity: Med | Status: Fixed
Where: backend/services/authService.js, backend/middleware/validateAppointment.js   Attack: NoSQL operator objects (`{"$ne": null}`) and rollover calendar dates (`2026-02-31`)   Impact: Unintended query behavior or invalid date booking
Fix: Enforced strict `typeof === 'string'` checks and exact UTC calendar validation (CHG-002)   Retest: BLOCKED on 2026-12-08 (unit.test.js & integration-security.test.js)

### VULN-003 | 2026-12-08 | Severity: Low | Status: Fixed
Where: backend/app.js   Attack: Missing hardening headers (`X-Powered-By` exposed, missing `nosniff`/`X-Frame-Options`) and no dedicated auth rate limit   Impact: Stack fingerprinting and brute-force login attempts
Fix: Disabled `x-powered-by`, added security headers, and added `/api/v1/auth` rate limiter (CHG-002)   Retest: BLOCKED on 2026-12-08 (integration-security.test.js)

### VULN-004 | 08-12-26 02:25 PM | Severity: Low | Status: Fixed
Where: backend/app.js, backend/services/authService.js, backend/middleware/errorHandler.js   Attack: Missing `Content-Security-Policy` header, unbounded password length (>128 chars) on register, and raw parser error message on malformed JSON   Impact: Potential bcrypt CPU strain on huge passwords or inconsistent 400 error message on malformed JSON
Fix: Added `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, capped register name/email/password lengths (6-128), and normalized `entity.parse.failed` to `400 Invalid JSON payload`   Retest: BLOCKED on 2026-12-08 (integration-security.test.js)

### Security Checklist (08-12-26 02:25 PM)
- Authentication: bcrypt hashed + select:false [✅], JWT 1h + HS256 [✅], auth rate-limited 30/min + generic 401 [✅], logout token blacklist [❌ -> ISS-003, non-goal]
- Authorization: authGuard on all private routes [✅], cancel ownership 403 [✅], server-side authorize(role) [✅], mass-assignment blocked (`role` & `fee`) [✅]
- Input & output: strict schema/type validation [✅], Mongoose queries parameterized [✅], no dangerous HTML sinks [✅], no file uploads/SSRF [✅]
- Transport & headers: HTTPS in prod [❌ -> ISS-003 local dev], nosniff/DENY/Referrer-Policy/CSP [✅], explicit CORS allowlist [✅], Bearer JWT (no cookies) [✅]
- Data & integrity: generic errors / no stacks [✅], no PII/secrets in logs [✅], clash + appointmentNo checks [✅], lockfiles committed [✅], no secrets in frontend bundle [✅], backend `npm audit` 0 vulns [✅], frontend `npm audit` breaking v7 only [❌ -> ISS-002]

### VULN-005 | 2026-12-08 | Severity: High | Status: Fixed
Where: backend/models/Appointment.js, backend/middleware/errorHandler.js   Attack: Concurrent identical `POST /api/v1/appointments` requests on same doctor/date/timeSlot bypassed `findOne` before `create`, returning `[201, 201]`   Impact: Double booking of a clinic slot under race condition
Fix: Added unique partial index on `{doctorId, date, timeSlot}` (`status in [booked, checked-in, in-consultation, completed]`) and mapped `11000` on `timeSlot` to `409 Slot already booked` (da945de)   Retest: BLOCKED on 2026-12-08 (`[201, 409]`)

### Security Hardening — Admin Extension (`feature/admin-panel`, 08-12-26)
- Session & Reset (`A02`): SHA-256 hashed refresh tokens with rotation, reuse family revocation, `User.tokenVersion` enforcement on `/auth/refresh` and `authGuard`, 15-minute hashed password reset tokens, and strict `5/min` rate limiting on `/auth/login`, `/auth/refresh`, and `/auth/forgot-password`.
- Authorization & Ownership (`A03-A05`): All `/api/v1/admin/*` endpoints behind `authGuard` + `authorize('admin')`; doctor schedule and profile updates verify `linkedUserId` ownership; reschedule reuses `slotLock` and partial unique slot index to prevent double-booking races.
- Secrets Hygiene: Verified `atlas-credentials.env`, `backend/.env`, and `frontend/.env` remain git-ignored (`git check-ignore`), with only redacted placeholders in `.env.example`, logs, and docs.
