/**
 * Nav — Responsive navigation bar reading routes from the module registry
 * Owner: M01 | Used by: Shell.jsx
 */
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { MODULES } from '../../lib/modules';
import { useAuth } from '../../context/AuthContext';
import NotificationBell from '../NotificationBell';

// Top bar on laptop, icons on tablet, drawer on mobile.
export default function Nav() {
  const { token, role, user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const items = MODULES.filter((m) => m.nav && (!m.roles || m.roles.includes(role)));
  const close = () => setOpen(false);

  const handleLogout = () => { close(); logout(); navigate('/'); };

  return (
    <header className="nav">
      <div className="nav__bar">
        <Link to="/" className="nav__brand" onClick={close}>MediSlot</Link>
        {token && (
          <button className="nav__toggle" aria-expanded={open} aria-controls="nav-links" aria-label="Toggle menu" onClick={() => setOpen((o) => !o)}>☰</button>
        )}
        {token && (
          <ul id="nav-links" className={`nav__links ${open ? 'nav__links--open' : ''}`}>
            {items.map((m) => (
              <li key={m.id}>
                <NavLink to={m.navPath || m.path} className="nav__link" onClick={close} title={m.label}>
                  <span aria-hidden="true">{m.icon}</span><span className="nav__label">{m.label}</span>
                </NavLink>
              </li>
            ))}
            <li><NotificationBell onClick={close} /></li>
            <li className="nav__user">{user?.name}</li>
            <li><button className="nav__link" onClick={handleLogout}>Log out</button></li>
          </ul>
        )}
      </div>
    </header>
  );
}
