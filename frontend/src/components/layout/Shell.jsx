import { Outlet } from 'react-router-dom';
import Nav from './Nav';

export default function Shell() {
  return (
    <div className="shell">
      <a href="#main" className="sr-only">Skip to content</a>
      <Nav />
      <main id="main" className="shell__main container"><Outlet /></main>
      <footer className="footer">MediSlot · Clinic appointments</footer>
    </div>
  );
}
