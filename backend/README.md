# MediSlot Backend
1. `cp .env.example .env` and fill `JWT_SECRET`, `MONGO_URI`, `SEED_DOCTOR_PASSWORD`, `SEED_PATIENT_PASSWORD`, and (for Admin Extension) `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD`
2. `npm install`
3. `npm run seed` (and `npm run seed:admin` for the admin account)
4. `npm start` → http://localhost:5000/health
5. `npm test` · `npm run lint` · `npm run typecheck`
Frontend: set `VITE_API_URL=http://localhost:5000` and `VITE_USE_MOCKS=false`.
