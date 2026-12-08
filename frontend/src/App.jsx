/**
 * App — Router wiring, lazy-loaded DoctorPanel, and global ErrorBoundary
 * Owner: M01, M05 | Used by: main.jsx
 */
import { Fragment, Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import ErrorBoundary from './components/layout/ErrorBoundary';
import NotFound from './components/layout/NotFound';
import ProtectedRoute from './components/layout/ProtectedRoute';
import Shell from './components/layout/Shell';
import { Skeleton } from './components/ui';
import { MODULES } from './lib/modules';
import LoginPage from './modules/auth/LoginPage';
import BookAppointmentPage from './modules/appointments/BookAppointmentPage';
import MyAppointmentsPage from './modules/appointments/MyAppointmentsPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import NotificationsPage from './pages/NotificationsPage';

// Page per registry key. DoctorPanel and AdminPanel are lazy-loaded chunks.
const DoctorPanel = lazy(() => import('./modules/doctor/DoctorPanel'));
const AdminPanel = lazy(() => import('./pages/admin/AdminPanel'));
const PAGES = {
  auth: <LoginPage />,
  book: <BookAppointmentPage />,
  'my-appointments': <MyAppointmentsPage />,
  doctor: <Suspense fallback={<div className="inset-panel">Loading doctor tools…</div>}><DoctorPanel /></Suspense>,
  admin: <Suspense fallback={<div className="inset-panel">Loading admin panel…</div>}><AdminPanel /></Suspense>,
};

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<Skeleton />}>
        <Routes>
          <Route element={<Shell />}>
            {MODULES.map((m) => (
              <Fragment key={m.id}>
                <Route
                  path={m.path}
                  element={m.auth ? <ProtectedRoute roles={m.roles}>{PAGES[m.key]}</ProtectedRoute> : PAGES[m.key]}
                />
              </Fragment>
            ))}
            <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
