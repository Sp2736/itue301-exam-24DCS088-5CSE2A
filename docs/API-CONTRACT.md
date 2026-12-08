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

## Admin Extension (`feature/admin-panel`, A01-A08)

- Health: `GET /api/v1/health` -> `200 {status:"ok", instanceId, uptimeSec}`
- Sessions & reset:
  - `POST /auth/refresh` (`{refreshToken}`) -> rotated `{token, refreshToken, user}` (reuse detection revokes token family)
  - `POST /auth/logout` (`{refreshToken}`) -> `200 {success:true, message}`
  - `POST /auth/forgot-password` (`{email}`) -> `200` generic confirmation (logs dummy reset URL/token when `DEMO_MODE=true`)
  - `POST /auth/reset-password` (`{token, newPassword}`) -> `200` password updated & refresh tokens revoked
- Doctor & appointments:
  - `GET /doctor/appointments` (`doctor`, linked `userId`) -> `200 {success, doctor, data, page, limit, total}`
  - `PATCH /appointments/:id/reschedule` (`patient` owner or `admin`, `{date, timeSlot}`) -> `200` updates slot with `slotLock` & 409 clash check
- Notifications (`authGuard`):
  - `GET /notifications/my`, `GET /notifications/unread-count`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read`
- Payments (`patient`):
  - `POST /payments` (`{appointmentId, method?}`) -> `201 {success, data:Payment}` (server computes amount; supports `DEMO_MODE`)
  - `GET /payments/my` -> `200` paginated patient payment history
- Admin (`/admin/*`, requires `authGuard` + `authorize('admin')`):
  - Users: `GET /admin/users`, `GET /admin/users/:id`, `POST /admin/users`, `PATCH /admin/users/:id`, `PATCH /admin/users/:id/status`, `POST /admin/users/:id/send-reset`
  - Doctors: `GET /admin/doctors`, `POST /admin/doctors`, `PUT /admin/doctors/:id`, `DELETE /admin/doctors/:id`, `PATCH /admin/doctors/:id/link-user`, `DELETE /admin/doctors/:id/link-user`
  - Appointments: `GET /admin/appointments`, `GET /admin/appointments/:id`, `PATCH /admin/appointments/:id/cancel`, `PATCH /admin/appointments/:id/status`
  - Notifications & Payments: `GET /admin/notifications`, `GET /admin/payments`, `POST /admin/payments/:id/refund`, `PATCH /admin/payments/:id/mark-paid`
  - Stats & System: `GET /admin/stats`, `GET /admin/system`, `POST /admin/system/cache/clear`
