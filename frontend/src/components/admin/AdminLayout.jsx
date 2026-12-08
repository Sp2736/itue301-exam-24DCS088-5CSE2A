/**
 * AdminLayout — Responsive admin shell with desktop sidebar and mobile top tabs
 * Owner: A01 | Used by: AdminPanel
 */
import { NavLink, Outlet } from 'react-router-dom';

const LINKS = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/doctors', label: 'Doctors' },
  { to: '/admin/appointments', label: 'Appointments' },
  { to: '/admin/payments', label: 'Payments' },
  { to: '/admin/notifications', label: 'Notifications' },
  { to: '/admin/system', label: 'System' },
];

export default function AdminLayout() {
  return (
    <div className="admin-shell">
      <aside className="admin-nav" aria-label="Admin navigation">
        <h2 className="admin-nav__title">Admin</h2>
        <nav className="admin-nav__list">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className="admin-nav__link">
              {l.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="admin-main">
        <Outlet />
      </div>
    </div>
  );
}
