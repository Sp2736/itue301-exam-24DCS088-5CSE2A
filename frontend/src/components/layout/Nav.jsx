/**
 * Nav — Responsive navigation bar reading routes from the module registry
 * Owner: M01 | Used by: Shell.jsx
 */
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { MODULES } from '../../lib/modules';
import { useAuth } from '../../context/AuthContext';
import { BrandMark, Icon } from '../ui';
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
        <Link to="/" className="nav__brand" onClick={close}>
          <BrandMark size={26} />
          <span>MediSlot</span>
        </Link>
        {token && (
          <button type="button" className="nav__toggle" aria-expanded={open} aria-controls="nav-links" aria-label="Toggle menu" onClick={() => setOpen((o) => !o)}>
            <Icon name={open ? 'close' : 'menu'} size={20} />
          </button>
        )}
        {token && (
          <ul id="nav-links" className={`nav__links ${open ? 'nav__links--open' : ''}`}>
            {items.map((m) => (
              <li key={m.id}>
                <NavLink to={m.navPath || m.path} className="nav__link" onClick={close} title={m.label}>
                  <Icon name={m.key} size={18} />
                  <span className="nav__label">{m.label}</span>
                </NavLink>
              </li>
            ))}
            <li><NotificationBell onClick={close} /></li>
            <li className="nav__user">{user?.name}</li>
            <li>
              <button type="button" className="nav__link nav__link--raised" onClick={handleLogout} title="Log out">
                <Icon name="logout" size={18} />
                <span className="nav__label">Log out</span>
              </button>
            </li>
          </ul>
        )}
      </div>
    </header>
  );
}
