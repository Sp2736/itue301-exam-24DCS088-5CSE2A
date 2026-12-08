/**
 * NotificationBell — Polls unread notification count every 30s and links to /notifications
 * Owner: A06 | Used by: Nav.jsx
 */
import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { Icon } from './ui';

export default function NotificationBell({ onClick }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let active = true;
    const load = () => {
      apiFetch('/api/v1/notifications/unread-count')
        .then((res) => { if (active) setCount(res.data?.count || 0); })
        .catch(() => {});
    };
    load();
    const timer = setInterval(load, 30000);
    return () => { active = false; clearInterval(timer); };
  }, []);

  return (
    <NavLink to="/notifications" className="nav__link bell-btn" onClick={onClick} title="Notifications">
      <Icon name="bell" size={18} />
      <span className="nav__label">Alerts</span>
      {count > 0 && <span className="bell-count" aria-label={`${count} unread`}>{count}</span>}
    </NavLink>
  );
}
