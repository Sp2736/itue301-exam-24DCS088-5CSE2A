/**
 * App — Router wiring, lazy-loaded DoctorPanel, and global ErrorBoundary
 * Owner: M01, M05 | Used by: main.jsx
 */
import { Suspense, lazy } from 'react';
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

// Page per registry key. DoctorPanel is lazy-loaded (M05 bundle-size task).
const DoctorPanel = lazy(() => import('./modules/doctor/DoctorPanel'));
const PAGES = {
  auth: <LoginPage />,
  book: <BookAppointmentPage />,
  'my-appointments': <MyAppointmentsPage />,
  doctor: <Suspense fallback={<p>Loading doctor tools…</p>}><DoctorPanel /></Suspense>,
};

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<Skeleton />}>
        <Routes>
          <Route element={<Shell />}>
            {MODULES.map((m) => (
              <Route key={m.id} path={m.path}
                element={m.auth ? <ProtectedRoute roles={m.roles}>{PAGES[m.key]}</ProtectedRoute> : PAGES[m.key]} />
            ))}
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
