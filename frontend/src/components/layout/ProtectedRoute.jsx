/**
 * ProtectedRoute — Guards routes for authentication token and allowed role
 * Owner: M01 | Used by: App.jsx
 */
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

// No token -> "/". Wrong role -> /my-appointments.
export default function ProtectedRoute({ roles = undefined, children }) {
  const { token, role } = useAuth();
  if (!token) return <Navigate to="/" replace />;
  if (roles && !roles.includes(role)) return <Navigate to="/my-appointments" replace />;
  return children;
}
