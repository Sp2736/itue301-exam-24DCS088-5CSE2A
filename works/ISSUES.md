# Issues

### ISS-001 | 08-12-26 02:12 PM | Status: Resolved | module: M01 | found by: user/backend
Problem: `npm start` hit Atlas TLS/ServerSelection error when `serverSelectionTimeoutMS: 5000` and `family: 4` were set in `backend/config/db.js`.   Cause: Tight 5s timeout / IPv4 force on Atlas SRV handshake.   Attempts: 2   Resolution: Restored default Mongoose serverSelectionTimeoutMS and IP family with `maxPoolSize: 10` (Refs: CHG-005).

### ISS-002 | 08-12-26 02:25 PM | Status: Open | module: M01 | found by: SECURITY
Problem: `npm audit --omit=dev` in `frontend/` reports 2 advisories in `react-router@6.26.2` (1 moderate, 1 high), fixable only via breaking upgrade to `react-router-dom@7.18.7`.   Cause: React Router v6 transitive dependency.   Attempts: 1 (`npm audit --omit=dev`)   Resolution: Deferred — only breaking v7 major bump exists and app is a client-only SPA without SSR hydration or untrusted redirect inputs.

### ISS-003 | 08-12-26 02:25 PM | Status: Open | module: M01 | found by: SECURITY
Problem: Stateless 1h JWTs are cleared client-side on logout without a server-side token revocation list, and local dev runs over HTTP.   Cause: `PROJECT.md` Non-goals forbid refresh tokens, Redis, and extra infra.   Attempts: 0   Resolution: Accepted by design for local exam scope (1h expiry + HS256 pinning).

### ISS-004 | 08-12-26 03:05 PM | Status: Resolved (on feature/admin-panel) | module: A02 | found by: ADMIN-PANEL
Problem: Session revocation / refresh tokens deferred in ISS-003 for `main` (`v1.0.0`) exam scope.   Cause: Intentional scoping split between `main` (M01-M07) and `feature/admin-panel` (A01-A10).   Attempts: 1   Resolution: Implemented SHA-256 hashed `RefreshToken` rotation with reuse detection, `User.tokenVersion` checks, and `POST /auth/logout` revocation on `feature/admin-panel` (Refs: ISS-003, CHG-009). `ISS-003` stays intentionally deferred on `main`.
