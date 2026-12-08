/**
 * AdminPanel — Lazy-loaded route tree for all /admin/* screens
 * Owner: A01 | Used by: App.jsx
 */
import { Route, Routes } from 'react-router-dom';
import AdminLayout from '../../components/admin/AdminLayout';
import AdminDashboardPage from './AdminDashboardPage';
import AdminUsersPage from './AdminUsersPage';
import AdminDoctorsPage from './AdminDoctorsPage';
import AdminAppointmentsPage from './AdminAppointmentsPage';
import AdminPaymentsPage from './AdminPaymentsPage';
import AdminNotificationsPage from './AdminNotificationsPage';
import AdminSystemPage from './AdminSystemPage';

export default function AdminPanel() {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<AdminDashboardPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="doctors" element={<AdminDoctorsPage />} />
        <Route path="appointments" element={<AdminAppointmentsPage />} />
        <Route path="payments" element={<AdminPaymentsPage />} />
        <Route path="notifications" element={<AdminNotificationsPage />} />
        <Route path="system" element={<AdminSystemPage />} />
      </Route>
    </Routes>
  );
}
