# PROJECT
Name: MediSlot
One-line goal: Patients book and track clinic appointments, doctors advance visit status, and cached reads stay fast.
Users & roles: patient: register, log in, book, view own appointments, cancel own booked ones; doctor: log in, toggle availability, advance appointment status; admin: exists in the User enum only, no screens
STACK: frontend=React (Vite) + React Router  backend=Express.js (Node.js)  db=MongoDB + Mongoose  lang=js
Auth: jwt — Bearer token (1h, payload id+role); bcrypt hashing; register always creates role patient; doctor accounts are seeded with role doctor in the DB; authGuard (401) then authorize(role) (403)
Allowed libs (ONLY these beyond stack defaults): react-router-dom, jsonwebtoken, bcrypt, node-cache, mongoose, dotenv, cors
Hosting/deploy: Local run for the exam; MongoDB Atlas free tier or local mongod; public GitHub repo itue301-exam-[roll-number]-[batch] with /frontend and /backend
Design notes: Clean clinical look, white and teal with a soft grey background, system sans-serif, card layout; status pill colours: booked=blue, checked-in=teal, in-consultation=orange, completed=green, cancelled=grey; desktop-first, responsive to tablet and mobile

## Data entities
- User(name:string req, email:string req unique lowercase, password:string req hashed select:false, phone:string match /^\d{10}$/, role:enum patient|doctor|admin default patient, timestamps) — owned by M01, relations: referenced by Appointment.patientId
- Doctor(name:string req, specialization:string req, consultationFee:number req min100 max5000, isAvailable:boolean default true, timestamps) — owned by M02, relations: referenced by Appointment.doctorId
- Appointment(appointmentNo:string req unique, patientId:ObjectId ref User req, doctorId:ObjectId ref Doctor req, date:Date req stored at midnight UTC, timeSlot:enum 09:00|09:30|10:00|10:30|11:00|11:30|12:00|12:30 req, visitType:enum in-person|video default in-person, fee:number min0, status:enum booked|checked-in|in-consultation|completed|cancelled default booked, timestamps) — owned by M03, relations: patientId→User, doctorId→Doctor; indexes {doctorId:1,date:1,timeSlot:1} and {patientId:1,date:-1}

## Modules (ordered by build sequence)
### M01 Auth & Foundation  — depends on: none
Purpose: Project skeleton, User model, JWT auth, middleware pipeline, React shell with auth state and routing.
Screens: LoginPage (/, with register toggle), NavBar (Link-based), ProtectedRoute, AuthContext {user, token, role, login(), logout()}
Endpoints: POST /api/v1/auth/register — create patient; public | POST /api/v1/auth/login — verify password, return JWT + user; public
Rules: Middleware files in /middleware: requestLogger (global, logs [METHOD] [PATH] [STATUS] [ms] on res.on('finish')), authGuard (401 if token missing/invalid/expired, sets req.user={id,role}), authorize(...roles) (403). 404 handler and global error handler registered last, returning {success:false,message} with no stack. Error mapping: ValidationError→400 with messages list, code 11000→409, CastError→400. Never return the password hash. ProtectedRoute redirects to / without a token. Server starts with npm start or node server.js. Config via .env, commit .env.example.
### M02 Doctors & Seed  — depends on: M01
Purpose: Doctor model, public listing, availability toggle, seed data.
Screens: none of its own (the doctor list feeds the BookAppointmentPage dropdown)
Endpoints: GET /api/v1/doctors — list doctors with fees; public | PATCH /api/v1/doctors/:id — toggle isAvailable; role doctor
Rules: Seed script creates ≥3 doctors (one with isAvailable:false) and one User with role doctor. Invalid ObjectId returns 400, unknown doctor returns 404. Toggle flips the current value.
### M03 Appointment Booking  — depends on: M02
Purpose: Patients book a slot with server-side fee and clash checks.
Screens: BookAppointmentPage (controlled form: doctor, date, timeSlot, visitType; live "Payable fee: ₹___" derived during render, not stored in state; shows appointmentNo on success or the server error message)
Endpoints: POST /api/v1/appointments — book; role patient
Rules: validateAppointment middleware returns 400 before any DB call (doctorId valid ObjectId, date valid and not in the past, timeSlot in allowed list, visitType allowed). 400 if doctor missing or unavailable. 409 if findOne({doctorId,date,timeSlot,status:{$ne:'cancelled'}}) matches. fee = consultationFee, or round(0.8×fee) for video; any client-sent fee is ignored. appointmentNo = "MS"+timestamp+random digits. Return 201.
### M04 My Appointments & Cancel  — depends on: M03
Purpose: Patient views, filters and cancels own appointments.
Screens: MyAppointmentsPage (loading indicator, error text "Unable to load your appointments. Please try again.", status filter, visit-type filter), AppointmentCard (presentational)
Endpoints: GET /api/v1/appointments/my — own list, sorted date desc, populate doctorId(name,specialization); role patient | PATCH /api/v1/appointments/:id/cancel — cancel own; owner only
Rules: AppointmentCard props: appointmentNo, doctorName, date (DD/MM/YYYY), timeSlot, visitType, status, fee, onCancel. Colour-map object for the status pill, VIDEO tag only for video, Cancel button only when status is booked and it calls onCancel(appointmentNo). Filters combine client-side on the fetched array with no extra request. 401 response calls logout() and redirects to /. Cancel allowed only from booked (else 400), 403 if not owner, and the item is updated in state from the response without a re-fetch. A cancelled slot can be rebooked. Reset loading in a finally block.
### M05 Doctor Panel & Status Flow  — depends on: M04
Purpose: Doctor-only lazy-loaded panel and forward-only status progression.
Screens: DoctorPanel (React.lazy + Suspense fallback "Loading doctor tools…"; heading plus a status-update placeholder; non-doctor roles redirect to /my-appointments)
Endpoints: PATCH /api/v1/appointments/:id/status — move to next status; role doctor
Rules: Allowed order is booked→checked-in→in-consultation→completed; backward or skipped moves and moves from cancelled/completed return 400; unknown id returns 404. Record the main bundle size from npm run build BEFORE adding lazy loading, then again after.
### M06 Caching & Events  — depends on: M05
Purpose: node-cache for the doctor list and an EventEmitter-based async reminder.
Screens: none
Endpoints: GET /api/v1/doctors — add node-cache (key 'doctors:all', TTL 60s) and an X-Cache: MISS|HIT header; public | PATCH /api/v1/doctors/:id — also calls cache.del('doctors:all'); role doctor
Rules: events/appointmentEvents.js exports one shared EventEmitter subclass instance. After save in POST /appointments, emit appointment-booked {appointmentNo, doctorName, date, timeSlot} and respond 201 without waiting. listeners/reminderListener.js is required once in server.js, simulates an SMS with a 2s delay, logs [REMINDER] start and [REMINDER] done with timestamps, and wraps everything in try/catch so it never crashes the server. The requestLogger line for POST must appear before [REMINDER] done.
### M07 Evidence & Documentation  — depends on: M06
Purpose: README content and report screenshots required for marking.
Screens: none
Endpoints: none
Rules: README.md holds project name, run steps for frontend and backend, MongoDB setup, Richardson Maturity Level (Level 2, justified in 2 lines), bundle-size before/after table, cache table (3 MISS + 3 HIT times with averages and a one-sentence interpretation), and a 3–5 line scaling analysis (node-cache→Redis, in-process EventEmitter→message queue, clash check→unique partial index or atomic DB operation, tied to stateless design). Report PDF [RollNo]_SetB_Report.pdf has 7 screenshots: MyAppointments with badges and both filters; POST 201; 409 double booking; build output with DoctorPanel chunk plus Network tab on Slow 3G; X-Cache MISS then HIT; console log with POST before [REMINDER] done; Compass document. Include one mapped DB error (e.g. duplicate email 409) in the report.

## Global requirements
- Responsive: laptop, tablet, mobile
- Performance targets: LCP < 2.5s; GET /doctors HIT noticeably faster than MISS; POST /appointments responds without waiting on the reminder
- Security: bcrypt hashing, JWT 1h expiry, password never returned, role never accepted from the client on register, no hardcoded credentials, no stack traces in responses
- Accessibility: basic WCAG AA

## Non-goals (agents must NOT build these)
- Admin screens or user management
- Real SMS, email or payment integration
- Doctor profile CRUD beyond the availability toggle, and doctor-to-user linking
- Rescheduling, appointment search or pagination, notifications UI
- Refresh tokens, password reset, TypeScript, Docker, CI/CD
- Redis, queues or multiple server instances (the scaling analysis is text only)

## Env vars needed
- MONGO_URI — MongoDB connection string
- JWT_SECRET — secret for signing JWTs
- PORT — backend port
- VITE_API_URL — backend base URL for the frontend

## Definition of done
- All modules merged, post-merge tests green, build passes, no open Critical/High vulnerabilities