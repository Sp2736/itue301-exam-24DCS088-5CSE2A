/**
 * NotFound — 404 fallback route view
 * Owner: M01 | Used by: App.jsx
 */
import { Link } from 'react-router-dom';
import { EmptyState } from '../ui';

export default function NotFound() {
  return <EmptyState title="Page not found" message="That page doesn't exist." action={<Link to="/">Go to home</Link>} />;
}
