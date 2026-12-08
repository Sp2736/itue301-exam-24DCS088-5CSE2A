/**
 * AuthContext — Session-persisted JWT auth state, login/logout, and API hooks
 * Owner: M01 | Used by: main.jsx, LoginPage, ProtectedRoute, Nav, MyAppointmentsPage
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { setAuthHooks } from '../lib/api/request';

const KEY = 'medislot.auth';
const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

function load() {
  try { return JSON.parse(sessionStorage.getItem(KEY)) || { token: null, user: null }; }
  catch { return { token: null, user: null }; }
}

export function AuthProvider({ children }) {
  const [state, setState] = useState(load);

  const login = useCallback((token, user) => {
    setState({ token, user });
    try { sessionStorage.setItem(KEY, JSON.stringify({ token, user })); } catch { /* storage unavailable */ }
  }, []);
  const logout = useCallback(() => {
    setState({ token: null, user: null });
    try { sessionStorage.removeItem(KEY); } catch { /* storage unavailable */ }
  }, []);

  // Let the API client read the token and trigger logout on 401.
  useEffect(() => { setAuthHooks({ getToken: () => state.token, onUnauthorized: logout }); }, [state.token, logout]);

  const value = useMemo(() => ({ user: state.user, token: state.token, role: state.user?.role || null, login, logout }), [state, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
