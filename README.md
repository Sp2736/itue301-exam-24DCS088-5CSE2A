<div align="center">

<img src="assets/banner.svg" alt="MediSlot banner" width="100%" />

<br/>

[![Frontend](https://img.shields.io/badge/frontend-React%20%2B%20Vite-0f766e?style=flat-square)](#-frontend)
[![Backend](https://img.shields.io/badge/backend-Express.js-134e4a?style=flat-square)](#-backend)
[![Database](https://img.shields.io/badge/database-MongoDB%20%2B%20Mongoose-47a248?style=flat-square)](#-data-model)
[![Auth](https://img.shields.io/badge/auth-JWT%20%2B%20bcrypt-3b82f6?style=flat-square)](#-authentication--authorization)
[![Cache](https://img.shields.io/badge/cache-node--cache-14b8a6?style=flat-square)](#-caching)
[![Events](https://img.shields.io/badge/async-EventEmitter-f97316?style=flat-square)](#-async-reminder-events)
[![REST](https://img.shields.io/badge/REST-Richardson%20Level%202-64748b?style=flat-square)](#-richardson-maturity-level)

**Patients book and track clinic appointments. Doctors advance visit status. Cached reads stay fast.**

</div>

---

## What is MediSlot?

MediSlot is a **small, full-stack clinic appointment system** built on the MERN stack (minus the heavy extras). It covers the whole visit lifecycle for two roles:

1. **Patients** register, log in, pick a doctor, date, slot and visit type, see the **payable fee update live**, and receive an appointment number on success.
2. **Patients** then view their own appointments, filter them by status and visit type, and cancel the ones still in `booked`.
3. **Doctors** log in, toggle their availability, and push each appointment forward through its status flow, one legal step at a time.

Behind the screens, the server does the work that must never be trusted to the client: **fee calculation, double-booking checks, ownership checks and status-transition rules** are all enforced server-side. Reads of the doctor list are cached with `node-cache`, and a booking triggers a **non-blocking reminder** through an `EventEmitter`, so the API responds without waiting on it.

> Built as a time-boxed exam project for **ITUE301**, with a deliberately small dependency list and a strict non-goals list (see [Scope](#-scope--non-goals)).

<br/>

<div align="center">
<img src="assets/status-flow.svg" alt="Appointment status flow" width="100%" />
<sub>Status transitions are forward-only. Skipping, going backwards, or moving out of <code>completed</code>/<code>cancelled</code> returns <code>400</code>.</sub>
</div>

---

## Table of Contents

- [Features](#-features)
- [Architecture at a Glance](#-architecture-at-a-glance)
- [Booking Flow](#-booking-flow)
- [Data Model](#-data-model)
- [Authentication & Authorization](#-authentication--authorization)
- [API Reference](#-api-reference)
- [Caching](#-caching)
- [Async Reminder Events](#-async-reminder-events)
- [Frontend](#-frontend)
- [Backend](#-backend)
- [Getting Started](#-getting-started)
- [Configuration Reference](#-configuration-reference)
- [Project Layout](#-project-layout)
- [Richardson Maturity Level](#-richardson-maturity-level)
- [Performance: Bundle Size](#-performance-bundle-size)
- [Performance: Cache Results](#-performance-cache-results)
- [Scaling Analysis](#-scaling-analysis)
- [Security Checklist](#-security-checklist)
- [Scope & Non-Goals](#-scope--non-goals)
- [Roadmap](#-roadmap)
- [Admin Extension](#-admin-extension-featureadmin-panel)

---

## ✨ Features

| Role | What they can do |
|---|---|
| 🧑‍⚕️ **Patient** | Register · log in · reset password · book · reschedule or cancel `booked` appointments · dummy pay · view notifications |
| 👩‍⚕️ **Doctor** | Log in · toggle availability · view linked schedule queue · advance appointment `booked → checked-in → in-consultation → completed` |
| 🛡 **Admin** | Manage users, doctors & doctor-user links, all appointments, dummy payments/refunds, notification logs, and system monitor (`/admin/*`) |

**Highlights**

- 💸 **Live fee preview**: "Payable fee: ₹___" is *derived during render*, never stored in state. Video visits get a flat 20% discount.
- 🚫 **Clash-proof booking**: one active appointment per doctor, date and slot. A cancelled slot can be rebooked.
- 🧭 **Forward-only status engine**: illegal transitions are rejected with `400`.
- ⚡ **Cached doctor list**: `X-Cache: MISS | HIT` header makes cache behaviour visible.
- 🔔 **Fire-and-forget reminders**: the `POST` returns `201` immediately; the simulated SMS completes 2 s later.
- 🪶 **Lazy-loaded doctor panel**: `React.lazy` + `Suspense` keeps the main bundle lean.

---

## 🏗 Architecture at a Glance

```mermaid
flowchart LR
    subgraph Client["🖥️ Frontend: React + Vite"]
        Router[React Router]
        Auth[AuthContext]
        Pages[Login · Book · My Appointments · Doctor Panel]
    end

    subgraph API["⚡ Express API /api/v1"]
        Log[requestLogger]
        Guard[authGuard → authorize]
        Valid[validateAppointment]
        Routes[Auth · Doctors · Appointments]
        Err[404 + global error handler]
    end

    subgraph Mem["🧠 In-process"]
        Cache[(node-cache<br/>doctors:all · 60s)]
        Bus{{EventEmitter<br/>appointment-booked}}
        Rem[reminderListener<br/>2s simulated SMS]
    end

    subgraph Data["🗄️ MongoDB"]
        Users[(users)]
        Docs[(doctors)]
        Appts[(appointments)]
    end

    Pages --> Router
    Router --> Auth
    Client <-->|JSON + Bearer JWT| API
    Log --> Guard --> Valid --> Routes --> Err
    Routes --> Users
    Routes --> Docs
    Routes --> Appts
    Routes <--> Cache
    Routes -->|emit after save| Bus --> Rem

    style Client fill:#f0fdfa,color:#134e4a,stroke:#14b8a6
    style API fill:#ffffff,color:#134e4a,stroke:#0f766e
    style Mem fill:#fff7ed,color:#7c2d12,stroke:#f97316
    style Data fill:#f0fdf4,color:#14532d,stroke:#22c55e
```

**The server is stateless apart from two in-process helpers** (the cache and the event emitter). Both are deliberate simplifications and are discussed in the [Scaling Analysis](#-scaling-analysis).

---

## 🔄 Booking Flow

```mermaid
sequenceDiagram
    participant P as Patient (React)
    participant API as Express
    participant V as validateAppointment
    participant DB as MongoDB
    participant Bus as EventEmitter
    participant R as reminderListener

    P->>API: POST /appointments {doctorId, date, timeSlot, visitType}
    API->>API: requestLogger → authGuard → authorize('patient')
    API->>V: shape checks (no DB call yet)
    V-->>API: ok (else 400)
    API->>DB: Doctor.findById(doctorId)
    DB-->>API: doctor (404/400 if missing or unavailable)
    API->>DB: findOne({doctorId, date, timeSlot, status ≠ cancelled})
    DB-->>API: null (else 409)
    API->>API: fee = consultationFee, or round(0.8 × fee) for video
    API->>DB: Appointment.create({... server-side fee, appointmentNo})
    API-)Bus: emit appointment-booked
    API-->>P: 201 {appointmentNo, ...}
    Note over API,P: Response does not wait for the reminder
    Bus-)R: handle event
    R->>R: [REMINDER] start → 2s delay → [REMINDER] done
```

**Order of operations matters:** validation → doctor check → clash check → fee → save → emit → respond. Any client-sent `fee` is ignored.

---

## 🗄 Data Model

```mermaid
erDiagram
    USER ||--o{ APPOINTMENT : "books (patientId)"
    DOCTOR ||--o{ APPOINTMENT : "receives (doctorId)"

    USER {
        string name
        string email UK
        string password "bcrypt, select:false"
        string phone "10 digits"
        enum role "patient | doctor | admin"
    }
    DOCTOR {
        string name
        string specialization
        number consultationFee "100 – 5000"
        boolean isAvailable "default true"
    }
    APPOINTMENT {
        string appointmentNo UK
        ObjectId patientId FK
        ObjectId doctorId FK
        date date "midnight UTC"
        enum timeSlot "09:00 – 12:30"
        enum visitType "in-person | video"
        number fee
        enum status "booked → completed | cancelled"
    }
```

| Entity | Notes |
|---|---|
| **User** | `email` unique + lowercase · `password` hashed with bcrypt and `select: false` · `phone` must match `/^\d{10}$/` · `role` defaults to `patient` |
| **Doctor** | `consultationFee` min 100, max 5000 · `isAvailable` defaults to `true` |
| **Appointment** | `appointmentNo` = `"MS" + timestamp + random digits` · `date` stored at **midnight UTC** · slots are 30-minute steps from `09:00` to `12:30` |

**Indexes on `Appointment`:** unique partial index `{ doctorId: 1, date: 1, timeSlot: 1 }` (active statuses `booked`, `checked-in`, `in-consultation`, `completed`) and `{ patientId: 1, date: -1 }` (my appointments, newest first).

---

## 🔐 Authentication & Authorization

- **JWT** in the `Authorization: Bearer <token>` header, **1 hour** expiry, payload `{ id, role }`.
- **bcrypt** for password hashing. The hash is never returned by any endpoint.
- **`POST /auth/register` always creates a `patient`.** The role is never read from the request body. Doctor accounts exist only because the [seed script](#-getting-started) creates them.
- Middleware pipeline: `requestLogger` → `authGuard` (**401**) → `authorize(...roles)` (**403**).

| Case | Status |
|---|---|
| Missing, invalid or expired token | `401` |
| Valid token, wrong role | `403` |
| Patient cancelling someone else's appointment | `403` |
| Frontend receives a `401` | calls `logout()` and redirects to `/` |

**Error mapping** (global handler, no stack traces, always `{ success: false, message }`):

| Source | Response |
|---|---|
| Mongoose `ValidationError` | `400` with a list of messages |
| Mongo duplicate key (`code 11000`), e.g. duplicate email | `409` |
| Mongoose `CastError` (bad ObjectId) | `400` |
| Unknown route | `404` |

---

## 🔌 API Reference

Base path: **`/api/v1`**

| Method | Route | Role | Purpose | Success |
|---|---|---|---|---|
| `POST` | `/auth/register` | public | Create a patient account | `201` |
| `POST` | `/auth/login` | public | Verify password, return JWT + user | `200` |
| `GET` | `/doctors` | public | List doctors with fees (cached, sends `X-Cache`) | `200` |
| `PATCH` | `/doctors/:id` | doctor | Toggle `isAvailable` (flips current value, clears cache) | `200` |
| `POST` | `/appointments` | patient | Book a slot (server-side fee and clash checks) | `201` |
| `GET` | `/appointments/my` | patient | Own appointments, date desc, doctor populated | `200` |
| `PATCH` | `/appointments/:id/cancel` | patient (owner) | Cancel an appointment, only from `booked` | `200` |
| `PATCH` | `/appointments/:id/status` | doctor | Move to the next status | `200` |

<details>
<summary><b>Booking rules and error codes</b></summary>

<br/>

`POST /appointments` request:

```json
{
  "doctorId": "64f1c0ffee...",
  "date": "2026-12-15",
  "timeSlot": "10:30",
  "visitType": "video"
}
```

| Condition | Status |
|---|---|
| `doctorId` not a valid ObjectId, `date` invalid or in the past, `timeSlot` or `visitType` not allowed | `400` (before any DB call) |
| Doctor does not exist or is unavailable | `400` |
| Same doctor + date + slot already held by a non-cancelled appointment | `409` |
| Fee | `consultationFee`, or `round(0.8 × fee)` for `video`. Client-sent `fee` is ignored |

`PATCH /appointments/:id/status` allowed order: `booked → checked-in → in-consultation → completed`.

| Condition | Status |
|---|---|
| Backward move, skipped step, or move from `cancelled` / `completed` | `400` |
| Unknown appointment id | `404` |

`PATCH /appointments/:id/cancel`: `400` unless status is `booked`, `403` if the caller is not the owner.

`PATCH /doctors/:id`: invalid ObjectId → `400`, unknown doctor → `404`.

</details>

<details>
<summary><b>Admin Extension endpoints (A01–A08)</b></summary>

<br/>

| Group | Endpoints | Role |
|---|---|---|
| **Health** | `GET /api/v1/health` (`{status, instanceId, uptimeSec}`) | public |
| **Sessions & Reset** | `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/forgot-password`, `POST /auth/reset-password` | public |
| **Doctor Queue** | `GET /doctor/appointments` | doctor |
| **Reschedule** | `PATCH /appointments/:id/reschedule` | patient (owner) / admin |
| **Notifications** | `GET /notifications/my`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` | any authenticated |
| **Dummy Payments** | `POST /payments`, `GET /payments/my` | patient |
| **Admin Users** | `GET /admin/users`, `GET /admin/users/:id`, `POST /admin/users`, `PATCH /admin/users/:id`, `PATCH /admin/users/:id/status`, `POST /admin/users/:id/send-reset` | admin |
| **Admin Doctors** | `GET /admin/doctors`, `POST /admin/doctors`, `PUT /admin/doctors/:id`, `DELETE /admin/doctors/:id`, `PATCH /admin/doctors/:id/link-user`, `DELETE /admin/doctors/:id/link-user` | admin |
| **Admin Appointments** | `GET /admin/appointments`, `GET /admin/appointments/:id`, `PATCH /admin/appointments/:id/cancel`, `PATCH /admin/appointments/:id/status` | admin |
| **Admin Payments & Logs** | `GET /admin/payments`, `POST /admin/payments/:id/refund`, `PATCH /admin/payments/:id/mark-paid`, `GET /admin/notifications` | admin |
| **Admin Monitor** | `GET /admin/stats`, `GET /admin/system`, `POST /admin/system/cache/clear` | admin |

</details>

---

## ⚡ Caching

`GET /api/v1/doctors` is served through **`node-cache`**:

| Setting | Value |
|---|---|
| Key | `doctors:all` |
| TTL | 60 seconds |
| Header | `X-Cache: MISS` on first read, `X-Cache: HIT` on subsequent reads |
| Invalidation | `PATCH /doctors/:id` calls `cache.del('doctors:all')` |

```text
GET /api/v1/doctors  →  X-Cache: MISS   (hits MongoDB, fills cache)
GET /api/v1/doctors  →  X-Cache: HIT    (served from memory)
PATCH /doctors/:id   →  cache cleared
GET /api/v1/doctors  →  X-Cache: MISS   (fresh data)
```

---

## 🔔 Async Reminder Events

A booking should not make the patient wait for an SMS. MediSlot decouples the two with Node's built-in `EventEmitter`:

- `events/appointmentEvents.js` exports **one shared emitter instance**.
- After the appointment is saved, `POST /appointments` emits `appointment-booked` with `{ appointmentNo, doctorName, date, timeSlot }` and **responds `201` without waiting**.
- `listeners/reminderListener.js` is `require`d **once** in `server.js`. It simulates an SMS with a **2 second delay**, logs `[REMINDER] start` and `[REMINDER] done` with timestamps, and wraps everything in `try/catch` so a failing listener can never crash the server.

Expected console ordering:

```text
[REMINDER] start  2026-12-15T09:30:00.120Z  MS1765...
[POST] [/api/v1/appointments] [201] [48ms]
[REMINDER] done   2026-12-15T09:30:02.124Z  MS1765...
```

The request-logger line for the `POST` must appear **before** `[REMINDER] done`.

---

## 🖥 Frontend

**Stack:** React (Vite) · React Router (`react-router-dom`) · plain CSS · JavaScript.

| Route | Screen | Notes |
|---|---|---|
| `/` | **LoginPage** | Login with a register toggle |
| `/book` | **BookAppointmentPage** | Controlled form (doctor, date, slot, visit type). Live *Payable fee* derived in render. Shows `appointmentNo` on success or the server error message |
| `/my-appointments` | **MyAppointmentsPage** | Loading indicator, error text *"Unable to load your appointments. Please try again."*, status and visit-type filters that combine client-side with no extra request |
| `/doctor` | **DoctorPanel** | `React.lazy` + `Suspense` (fallback *"Loading doctor tools…"*). Non-doctors are redirected to `/my-appointments` |
| `/notifications` | **NotificationsPage** | Paginated notification inbox with mark-read controls + NavBar `NotificationBell` |
| `/forgot-password`, `/reset-password/:token` | **Forgot/ResetPasswordPage** | Dummy password reset flow showing `resetLink` when `DEMO_MODE=true` |
| `/admin/*` | **AdminPanel** | `React.lazy` + `Suspense` admin shell (`Dashboard`, `Users`, `Doctors`, `Appointments`, `Payments`, `Notifications`, `System`) |

Shared pieces: **NavBar** (Link-based), **ProtectedRoute** (redirects to `/` without a token), **AuthContext** `{ user, token, role, login(), logout() }`, **AppointmentCard** (presentational).

**Status pill colours**

| Status | Colour |
|---|---|
| `booked` | 🔵 blue |
| `checked-in` | 🟢 teal |
| `in-consultation` | 🟠 orange |
| `completed` | 🟢 green |
| `cancelled` | ⚪ grey |

**Design:** clean clinical look, white and teal on a soft grey background, system sans-serif, card layout, desktop-first and responsive down to tablet and mobile, targeting basic WCAG AA.

---

## ⚙ Backend

**Stack:** Node.js · Express.js · MongoDB · Mongoose · `jsonwebtoken` · `bcrypt` · `node-cache` · `dotenv` · `cors`.

| Path | Responsibility |
|---|---|
| `middleware/requestLogger.js` | Logs `[METHOD] [PATH] [STATUS] [ms]` on `res.on('finish')` |
| `middleware/authGuard.js` | Verifies the Bearer token, sets `req.user = { id, role }` (401) |
| `middleware/authorize.js` | `authorize(...roles)` role gate (403) |
| `middleware/validateAppointment.js` | Rejects bad booking input with 400 before any DB call |
| `middleware/errorHandler.js` | 404 handler + global error handler (registered last, no stack) |
| `models/` | `User`, `Doctor`, `Appointment`, `Notification`, `Payment`, `RefreshToken`, `PasswordReset` |
| `routes/` + `services/` | Auth, doctors, appointments, notifications, payments, tokens, password reset, dummy providers |
| `controllers/admin/` | `users`, `doctors`, `appointments`, `notifications`, `payments`, `stats`, `system` |
| `cache/` + `queue/` | `cacheAdapter` (`node` / `redis-dummy`), in-memory `jobQueue` (3 retries + dead-letter) |
| `config/` + `utils/` | Env config, DB pool, `AppError`, `rateLimiter`, `paginate`, `escapeRegex` |
| `events/appointmentEvents.js` | Shared `EventEmitter` instance |
| `listeners/` | `reminderListener.js` (2s simulated SMS), `notificationListener.js` (in-app + queued SMS) |
| `scripts/` | `seed.js`, `seedAdmin.js`, `backfillSlotLock.js`, `simulateInstances.js`, `dummyLb.js` |

---

## 🚀 Getting Started

**Prerequisites:** Node.js 18+, and MongoDB (Atlas free tier **or** a local `mongod`).

### 1. Clone

```bash
git clone https://github.com/Sp2736/itue301-exam-24DCS088-5CSE2A.git
cd itue301-exam-24DCS088-5CSE2A
```

### 2. MongoDB setup

<details>
<summary><b>Option A: MongoDB Atlas (free tier)</b></summary>

1. Create a free **M0** cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user.
3. Under **Network Access**, allow your IP.
4. Click **Connect → Drivers** and copy the connection string into `MONGO_URI`.

</details>

<details>
<summary><b>Admin Extension endpoints (A01–A08)</b></summary>

<br/>

| Group | Endpoints | Role |
|---|---|---|
| **Health** | `GET /api/v1/health` (`{status, instanceId, uptimeSec}`) | public |
| **Sessions & Reset** | `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/forgot-password`, `POST /auth/reset-password` | public |
| **Doctor Queue** | `GET /doctor/appointments` | doctor |
| **Reschedule** | `PATCH /appointments/:id/reschedule` | patient (owner) / admin |
| **Notifications** | `GET /notifications/my`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` | any authenticated |
| **Dummy Payments** | `POST /payments`, `GET /payments/my` | patient |
| **Admin Users** | `GET /admin/users`, `GET /admin/users/:id`, `POST /admin/users`, `PATCH /admin/users/:id`, `PATCH /admin/users/:id/status`, `POST /admin/users/:id/send-reset` | admin |
| **Admin Doctors** | `GET /admin/doctors`, `POST /admin/doctors`, `PUT /admin/doctors/:id`, `DELETE /admin/doctors/:id`, `PATCH /admin/doctors/:id/link-user`, `DELETE /admin/doctors/:id/link-user` | admin |
| **Admin Appointments** | `GET /admin/appointments`, `GET /admin/appointments/:id`, `PATCH /admin/appointments/:id/cancel`, `PATCH /admin/appointments/:id/status` | admin |
| **Admin Payments & Logs** | `GET /admin/payments`, `POST /admin/payments/:id/refund`, `PATCH /admin/payments/:id/mark-paid`, `GET /admin/notifications` | admin |
| **Admin Monitor** | `GET /admin/stats`, `GET /admin/system`, `POST /admin/system/cache/clear` | admin |

</details>

<details>
<summary><b>Option B: Local mongod</b></summary>

1. Install MongoDB Community Edition and start it (`mongod`).
2. Use `MONGO_URI=mongodb://127.0.0.1:27017/medislot`.

</details>

<details>
<summary><b>Admin Extension endpoints (A01–A08)</b></summary>

<br/>

| Group | Endpoints | Role |
|---|---|---|
| **Health** | `GET /api/v1/health` (`{status, instanceId, uptimeSec}`) | public |
| **Sessions & Reset** | `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/forgot-password`, `POST /auth/reset-password` | public |
| **Doctor Queue** | `GET /doctor/appointments` | doctor |
| **Reschedule** | `PATCH /appointments/:id/reschedule` | patient (owner) / admin |
| **Notifications** | `GET /notifications/my`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` | any authenticated |
| **Dummy Payments** | `POST /payments`, `GET /payments/my` | patient |
| **Admin Users** | `GET /admin/users`, `GET /admin/users/:id`, `POST /admin/users`, `PATCH /admin/users/:id`, `PATCH /admin/users/:id/status`, `POST /admin/users/:id/send-reset` | admin |
| **Admin Doctors** | `GET /admin/doctors`, `POST /admin/doctors`, `PUT /admin/doctors/:id`, `DELETE /admin/doctors/:id`, `PATCH /admin/doctors/:id/link-user`, `DELETE /admin/doctors/:id/link-user` | admin |
| **Admin Appointments** | `GET /admin/appointments`, `GET /admin/appointments/:id`, `PATCH /admin/appointments/:id/cancel`, `PATCH /admin/appointments/:id/status` | admin |
| **Admin Payments & Logs** | `GET /admin/payments`, `POST /admin/payments/:id/refund`, `PATCH /admin/payments/:id/mark-paid`, `GET /admin/notifications` | admin |
| **Admin Monitor** | `GET /admin/stats`, `GET /admin/system`, `POST /admin/system/cache/clear` | admin |

</details>

### 3. Backend

```bash
cd backend
cp .env.example .env      # fill in MONGO_URI, JWT_SECRET, SEED_DOCTOR_PASSWORD
npm install
npm run seed              # 12 doctors (3 linked, 2 unavailable) + 80 patients + 400 appointments + payments + notifications (4/35/150 on main)
npm run seed:admin        # idempotent admin user + doctor linking
npm start                 # or: node server.js
```

### 4. Frontend (separate shell)

```bash
cd frontend
cp .env.example .env      # set VITE_API_URL, e.g. http://localhost:5000
npm install
npm run dev
```

Open the Vite URL, register as a patient, and book your first slot.

> **Doctor login:** doctor accounts are created only by the seed script. Check `backend/scripts/seed.js` for the seeded doctor's email and set the password through your own environment. **Credentials are never hardcoded in the repo.**

---

## 🔧 Configuration Reference

| Variable | Where | Purpose |
|---|---|---|
| `MONGO_URI` | backend | MongoDB connection string |
| `JWT_SECRET` | backend | Secret used to sign JWTs. Use a long random value |
| `PORT` | backend | Backend port |
| `CORS_ORIGINS` | backend | Comma-separated allowed frontend origins |
| `SEED_DOCTOR_EMAIL` | backend | Seeded doctor login email |
| `SEED_DOCTOR_PASSWORD` | backend | Seeded doctor login password |
| `SEED_PATIENT_PASSWORD` | backend | Shared password for seeded patient accounts |
| `ADMIN_SEED_EMAIL` | backend | Admin login email (used by `npm run seed:admin`) |
| `ADMIN_SEED_PASSWORD` | backend | Admin login password (used by `npm run seed:admin`) |
| `DEMO_MODE` | backend | Enables demo banners and returns `resetLink` in forgot-password (`true`/`false`) |
| `FRONTEND_URL` | backend | Base URL used inside dummy password-reset links |
| `REFRESH_TOKEN_DAYS` | backend | Refresh token lifetime in days (default `7`) |
| `RESET_TOKEN_MINUTES` | backend | Password reset token lifetime in minutes (default `15`) |
| `DUMMY_SMS_DELAY_MS` | backend | Simulated SMS latency in ms (default `2000`) |
| `DUMMY_PAYMENT_DELAY_MS` | backend | Simulated payment latency in ms (default `1500`) |
| `CACHE_DRIVER` | backend | `node` (exam default) or `redis-dummy` |
| `INSTANCE_ID` | backend | Instance label for logs, `/api/v1/health`, and `X-Instance-Id` |
| `VITE_API_URL` | frontend | Backend base URL |
| `VITE_USE_MOCKS` | frontend | Enable local mock data (`true`/`false`) |

Commit **`.env.example`** only. Never commit `.env`.

---

## 📁 Project Layout

```text
itue301-exam-24DCS088-5CSE2A/
├── .github/workflows/ci.yml  # CI typecheck, test, build, dummy deploy
├── backend/
│   ├── cache/                # cacheAdapter, nodeCacheAdapter, redisDummyAdapter
│   ├── config/               # env config, db connection, cache compatibility wrapper
│   ├── controllers/admin/    # users, doctors, appointments, notifications, payments, stats, system
│   ├── events/               # appointmentEvents.js (shared EventEmitter)
│   ├── listeners/            # reminderListener.js, notificationListener.js
│   ├── middleware/           # requestLogger, authGuard, authorize, validateAppointment, errorHandler
│   ├── models/               # User, Doctor, Appointment, Notification, Payment, RefreshToken, PasswordReset
│   ├── queue/                # jobQueue.js (in-memory FIFO with retries + dead-letter)
│   ├── routes/               # auth, doctors, doctor, appointments, notifications, payments, admin
│   ├── services/             # Business logic + dummy/{smsProvider, emailProvider, paymentGateway}
│   ├── utils/                # AppError, rateLimiter, paginate, escapeRegex
│   ├── scripts/              # seed.js, seedAdmin.js, backfillSlotLock.js, simulateInstances.js, dummyLb.js
│   ├── tests/                # Unit, integration, security, and A02–A08 test suites
│   ├── Dockerfile
│   ├── tsconfig.json         # checkJs JSDoc typecheck config
│   ├── app.js
│   ├── server.js
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/       # ui/, layout/, admin/, NotificationBell, PayDummyModal, RescheduleModal, PaymentBadge, DemoBanner
│   │   ├── constants/        # statusColors.js
│   │   ├── context/          # AuthContext (access + refresh rotation)
│   │   ├── hooks/            # usePaginatedFetch.js
│   │   ├── lib/              # api/, api.js, modules.js, format.js
│   │   ├── modules/          # auth/, appointments/, doctor/ (lazy DoctorPanel)
│   │   ├── pages/            # ForgotPasswordPage, ResetPasswordPage, NotificationsPage, admin/ (lazy AdminPanel)
│   │   ├── styles/           # tokens.css, base.css, ui.css, layout.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── tests/                # Frontend unit tests
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── tsconfig.json         # checkJs JSDoc typecheck config
│   └── .env.example
├── docker-compose.yml
├── tests/e2e/                # Post-merge black-box smoke & contract suite
└── README.md
```

---

## 📐 Richardson Maturity Level

**MediSlot is Level 2.**

It uses **resources and nouns** (`/doctors`, `/appointments`) with **proper HTTP verbs** (`GET`, `POST`, `PATCH`) and **meaningful status codes** (`201`, `400`, `401`, `403`, `404`, `409`).
It does **not** return hypermedia links (HATEOAS), so it does not reach Level 3.

---

## 📦 Performance: Bundle Size

The doctor panel is split out with `React.lazy`. Bundle size recorded from `npm run build` **before** and **after** adding lazy loading:

| Build | Main bundle (JS) | Gzipped | Extra chunk |
|---|---|---|---|
| Before lazy loading | `183.11 kB` | `59.60 kB` | none |
| After lazy loading | `182.04 kB` | `59.62 kB` | `DoctorPanel-*.js` `2.37 kB` (`1.12 kB` gzip) |
| With admin extension (`feature/admin-panel`) | `194.50 kB` | `62.86 kB` | `DoctorPanel-*.js` `3.96 kB`, `AdminPanel-*.js` `23.58 kB` |

> *Fill in from your own `npm run build` output. Insert the real numbers, don't estimate.*

---

## 🧪 Performance: Cache Results

`GET /api/v1/doctors` response time over 6 requests (3 cold, 3 warm):

| # | `X-Cache` | Time (ms) |
|---|---|---|
| 1 | MISS | `145.49` |
| 2 | MISS | `102.66` |
| 3 | MISS | `97.92` |
| 4 | HIT | `4.82` |
| 5 | HIT | `4.62` |
| 6 | HIT | `7.15` |
| | **MISS average** | `115.36` |
| | **HIT average** | `5.53` |

**Interpretation:** HIT responses were ~20.9× faster (5.53 ms vs 115.36 ms average) because `node-cache` serves the doctor list directly from process memory and skips the MongoDB Atlas round trip.

---

## 📈 Scaling Analysis

MediSlot keeps the API **stateless** (no sessions, identity travels in the JWT), so extra server instances are possible. A few in-process shortcuts would need replacing first:

- **`node-cache` → Redis.** The cache lives in one process's memory. With several instances each would hold its own copy and invalidation (`cache.del`) would reach only one of them. A shared Redis fixes both.
- **In-process `EventEmitter` → message queue.** Events vanish if the process dies, and are handled only by the instance that emitted them. A queue (e.g. RabbitMQ, SQS) gives durability, retries and independent workers.
- **Clash check → already enforced via unique partial index.** `findOne` + `create` has a race window under concurrent requests; the MongoDB partial unique index on `{doctorId, date, timeSlot}` (active statuses) makes the database the atomic arbiter and maps collisions (`11000`) to `409`.
- **Why this works at all:** because requests carry no server-side session, any instance can serve any request once shared state (cache, events, uniqueness) moves out of process.

---

## 🛡 Security Checklist

- [x] Passwords hashed with **bcrypt**, `select: false`, never returned
- [x] **JWT** with 1 hour expiry, `HS256` pinning, and SHA-256 hashed refresh token rotation with reuse detection
- [x] Security headers (`CSP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`) and auth rate limiting
- [x] Partial unique slot index + `slotLock` blocking concurrent double-booking races (`409`)
- [x] `role` **never accepted from the client** on register
- [x] Server-computed `fee`. Client value ignored
- [x] No hardcoded credentials. `.env` git-ignored, `.env.example` committed
- [x] No stack traces in error responses
- [x] Ownership check on cancel (`403`)
- [x] Input validated **before** any DB call on booking
- [x] Only the allowed dependency list is used

---

## 🚫 Scope & Non-Goals

Deliberately **not** built:

- Admin screens or user management
- Real SMS, email or payment integration
- Doctor profile CRUD beyond the availability toggle, and doctor-to-user linking
- Rescheduling, appointment search or pagination, notifications UI
- Refresh tokens, password reset, TypeScript, Docker, CI/CD
- Redis, queues or multiple server instances (the scaling analysis is text only)

---

## 🗺 Roadmap

- [x] Auth, JWT and middleware pipeline
- [x] Doctors, seed data and availability toggle
- [x] Booking with server-side fee and clash checks
- [x] My appointments, filters and cancel
- [x] Doctor panel (lazy-loaded) and forward-only status flow
- [x] `node-cache` and event-driven reminders
- [ ] Evidence: screenshots and report PDF (`[RollNo]_SetB_Report.pdf`)
- [x] Fill in bundle-size and cache measurement tables above

---

## 🛠 Admin Extension (`feature/admin-panel`)

The `feature/admin-panel` branch extends MediSlot with an admin panel (`/admin/*`), refresh tokens, password reset, doctor-user linking, rescheduling (`slotLock`), notifications, dummy payments, and runtime simulations—using **zero new runtime npm dependencies** (`DEMO_MODE=false` + `CACHE_DRIVER=node` preserves exact exam behavior).

### Admin Setup
1. Set `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` in `backend/.env`.
2. Run `npm run seed:admin` in `backend/` (idempotent; also links the seeded doctor user to one doctor).
3. Backfill `slotLock` on pre-existing appointments if needed: `node scripts/backfillSlotLock.js`.

### Simulated Services & Scaling Demos
- **Dummy providers:** SMS (`[DUMMY-SMS]`, phones ending in `0000` fail to demonstrate 3 retries + dead-letter), Email (`[DUMMY-EMAIL]`, returns `resetLink` when `DEMO_MODE=true`), Payment Gateway (`[DUMMY-PAY]`, card `4242` passes, `0002` declines with `402`, UPI `fail@dummy` declines).
- **Dummy Redis (`CACHE_DRIVER=redis-dummy`):** Plain in-memory `Map` + TTL timers storing JSON strings and logging `[REDIS-DUMMY]`.
- **Multi-instance demo:** Run `node scripts/simulateInstances.js` (ports `5001–5003`, `INSTANCE_ID=i1..i3`) and `node scripts/dummyLb.js` (round-robin proxy on `5000`, logging `[LB-DUMMY]`) to observe per-instance cache misses vs DB `slotLock` preventing concurrent double-booking across instances.

### Engineering Tooling & Accepted Trade-offs
- **JSDoc Type Check:** `npm run typecheck` (`tsc --noEmit` with `allowJs: true, checkJs: true`) in both apps without migrating away from JavaScript.
- **Docker & CI:** `docker-compose.yml` (`mongo:7`, `backend`, `frontend` via Nginx) and `.github/workflows/ci.yml` (`typecheck`, `test`, `build`, dummy `deploy-demo`). `npm start` remains the primary run method.
- **Trade-offs:** Deactivating a user revokes refresh tokens immediately while existing 1h access tokens remain valid until expiry; refresh tokens live in `localStorage` for the local demo (production would use `HttpOnly` cookies); in-memory `jobQueue` state resets on restart.

### Viva Sheet

| Feature | File | One-sentence explanation |
|---|---|---|
| Admin Shell & Auth Guard | `backend/routes/admin.routes.js` | Admin routes share one guard at the router level, so no endpoint can be added without it. |
| Refresh Tokens & Reset | `backend/services/tokenService.js` | Short access token limits damage if stolen; the refresh token is hashed in the DB and rotated on every use. |
| User Deactivation | `backend/controllers/admin/users.controller.js` | Deactivate instead of delete keeps appointment history intact. |
| Doctor-User Linking | `backend/controllers/admin/doctors.controller.js` | Linking is optional per doctor, so existing behavior never breaks; once linked, ownership is enforced. |
| Slot Lock & Reschedule | `backend/services/appointmentService.js` | The app check gives a friendly error; the unique index is what actually stops two simultaneous bookings. |
| Notification Queue | `backend/queue/jobQueue.js` | The queue is dummy and in-process on purpose; the handler signature is what a real queue worker would use. |
| Dummy Payments | `backend/services/dummy/paymentGateway.js` | The gateway is a function with the same input and output a real gateway wrapper would have; only the body is simulated. |
| Cache Adapter & Sim | `backend/cache/cacheAdapter.js` | These scripts demonstrate why in-process state breaks behind a load balancer; Redis/queues plug into the adapter boundary. |
| JSDoc Typecheck & CI | `backend/tsconfig.json`, `.github/workflows/ci.yml` | Type-checking via JSDoc gives type safety on the JS code without rewriting the exam project. |

<div align="center">
<sub>MediSlot · ITUE301 exam project · React · Express · MongoDB</sub>
</div>
