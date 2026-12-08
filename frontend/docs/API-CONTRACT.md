# API Contract (BACKEND-00 builds against this)

Base: `VITE_API_URL`. JSON only. Bearer JWT (1h, payload `{id, role}`) in `Authorization`.
Success: `{ success: true, data }`. Error: `{ success: false, message, messages?, errors? }` (no stack traces).
Error mapping: ValidationError→400 (`messages`/`errors` = messages list), duplicate key→409, CastError→400, no/invalid token→401, wrong role→403, unknown id→404.
Pagination: none (non-goal).

| Client fn (`lib/api/`) | Method + path | Auth | Request body | Success response | Errors |
|---|---|---|---|---|---|
| `register` (auth.js) | `POST /api/v1/auth/register` | public | `{name, email, phone(10 digits), password}` | 201 `{success, data:{_id,name,email,role:"patient"}, token, user}` | 400 validation, 409 email exists |
| `login` (auth.js) | `POST /api/v1/auth/login` | public | `{email, password}` | 200 `{success, token, user:{_id,name,email,role}}` | 400/401 bad credentials |
| `listDoctors` (doctors.js) | `GET /api/v1/doctors` | public | none | 200 `{success, data:[{_id,name,specialization,consultationFee,isAvailable}]}`; header `X-Cache: MISS\|HIT` (M06) | 500 |
| `toggleAvailability` (doctors.js) | `PATCH /api/v1/doctors/:id` | doctor | none (flips current value) | 200 `{success, data:Doctor}` | 400 bad id, 401, 403, 404 |
| `bookAppointment` (appointments.js) | `POST /api/v1/appointments` | patient | `{doctorId, date(YYYY-MM-DD), timeSlot, visitType}` (client fee ignored) | 201 `{success, data:Appointment}` incl. `appointmentNo`, server `fee` | 400 validation/doctor missing or unavailable/past date, 401, 403, 409 slot taken |
| `getMyAppointments` (appointments.js) | `GET /api/v1/appointments/my` | patient | none | 200 `{success, data:[Appointment]}` sorted date desc, `doctorId` populated `{_id,name,specialization}` | 401 |
| `cancelAppointment` (appointments.js) | `PATCH /api/v1/appointments/:id/cancel` | patient (owner) | none | 200 `{success, data:Appointment}` | 400 not `booked`/bad id, 401, 403 not owner, 404 |
| `advanceStatus` (appointments.js) | `PATCH /api/v1/appointments/:id/status` | doctor | none (server moves to next status) | 200 `{success, data:Appointment}` | 400 invalid/terminal move, 401, 403, 404 |

`:id` is the Mongo `_id`. UI cards display `appointmentNo`.

Appointment: `{_id, appointmentNo, patientId, doctorId, date(ISO, midnight UTC), timeSlot("09:00".."12:30" by 30min), visitType("in-person"|"video"), fee, status("booked"|"checked-in"|"in-consultation"|"completed"|"cancelled"), createdAt, updatedAt}`.
Status order: booked → checked-in → in-consultation → completed.

## Admin Extension (`feature/admin-panel`, A01-A08)
- Token refresh & reset: `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, `POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/reset-password`
- Patient reschedule & dummy payments: `PATCH /api/v1/appointments/:id/reschedule`, `POST /api/v1/payments`, `GET /api/v1/payments/my`
- Notifications inbox: `GET /api/v1/notifications/my`, `GET /api/v1/notifications/unread-count`, `PATCH /api/v1/notifications/read-all`, `PATCH /api/v1/notifications/:id/read`
- Linked doctor queue: `GET /api/v1/doctor/appointments`
- Admin routes (`/api/v1/admin/*`, `admin` role): `/users*`, `/doctors*` (including `/link-user`), `/appointments*`, `/notifications`, `/payments*` (`/refund`, `/mark-paid`), `/stats`, `/system`, and `/system/cache/clear`.
