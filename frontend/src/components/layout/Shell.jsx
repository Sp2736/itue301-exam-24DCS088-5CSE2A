/**
 * Shell — Page layout frame with skip link, Nav, main Outlet, and footer
 * Owner: M01 | Used by: App.jsx
 */
import { Outlet } from 'react-router-dom';
import Nav from './Nav';

export default function Shell() {
  return (
    <div className="shell">
      <a href="#main" className="skip-link">Skip to content</a>
      <Nav />
      <main id="main" className="shell__main container"><Outlet /></main>
      <footer className="footer">MediSlot · Clinic appointments</footer>
    </div>
  );
}
