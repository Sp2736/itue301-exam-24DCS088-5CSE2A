# API CONTRACT — base `/api/v1`

Success: `{success:true, data}` (auth endpoints also expose top-level `token`, `user`).
Error: `{success:false, message, messages?, errors?}` (no stack traces).

| Method | Path | Auth | Body | Result |
|---|---|---|---|---|
| POST | /auth/register | public | name, email, password, phone? | 201 `{success, data:user, token, user}` (role=patient always); 400/409 |
| POST | /auth/login | public | email, password | 200 `{success, token, user}`; 401 bad creds |
| GET | /doctors | public | – | 200 `{success, data:[Doctor]}`; header `X-Cache: MISS\|HIT` (60s TTL) |
| PATCH | /doctors/:id | doctor | – | 200 `{success, data:Doctor}` (`isAvailable` flipped, invalidates `doctors:all`); 400/404 |
| POST | /appointments | patient | doctorId, date, timeSlot, visitType? | 201 `{success, data:Appointment}`; emits `appointment-booked`; 400/409 |
| GET | /appointments/my | patient | – | 200 `{success, data:[Appointment]}` (doctorId populated `name,specialization`), date desc |
| PATCH | /appointments/:id/cancel | patient(owner) | – | 200 `{success, data:Appointment}`; 400 not booked; 403; 404 |
| PATCH | /appointments/:id/status | doctor | – | 200 `{success, data:Appointment}` (next status); 400; 404 |

Health: `GET /health` -> `{status:"ok"}`

## CONTRACT CHANGES
- Auth responses expose top-level `{token, user}` (and `data: user` on register) with `_id` and `id` to match frontend `AuthContext` and `useAuthForm`.
- Error shape follows PROJECT.md (`{success:false,message}`) with both `messages` and `errors` arrays on 400 validation errors.
- M06 (`node-cache`, `X-Cache: MISS|HIT`, `EventEmitter` reminder) implemented.
- Admin Extension (`feature/admin-panel`, A01-A08) adds:
  - `GET /api/v1/health`
  - `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/forgot-password`, `POST /auth/reset-password`
  - `GET /doctor/appointments` (`doctor`, linked `userId`)
  - `PATCH /appointments/:id/reschedule` (`patient` owner or `admin`)
  - `GET /notifications/my`, `GET /notifications/unread-count`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read`
  - `POST /payments`, `GET /payments/my` (`patient`)
  - `/admin/*` (`admin`): users CRUD/status/reset, doctors CRUD/link-user, appointments list/get/cancel/status, notifications list, payments list/refund/mark-paid, stats, system, and cache clear.
