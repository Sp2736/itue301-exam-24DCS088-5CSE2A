# MediSlot Frontend

React (Vite) + React Router, plain JavaScript.

## Run
```
npm install
cp .env.example .env   # VITE_USE_MOCKS=true works without a backend
npm run dev            # http://localhost:5173
npm run build
npm run typecheck
npm test
```
Mock logins: any email + any password. An email containing "doctor" signs in as a doctor.

## Structure
- `src/lib/modules.js` registry (nav + routes), `src/lib/api/` client, `docs/API-CONTRACT.md`
- `src/utils/apiFetch.js` wrapper with silent refresh retry (`feature/admin-panel`)
- `src/pages/` (`ForgotPasswordPage`, `ResetPasswordPage`, `NotificationsPage`, lazy `admin/AdminPanel`)
- `src/components/ui`, `src/components/layout`, `src/components/admin`, `src/modules/<name>/`, `src/styles/tokens.css`

## Env
`VITE_API_URL`, `VITE_USE_MOCKS`
