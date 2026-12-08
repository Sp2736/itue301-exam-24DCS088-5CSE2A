/**
 * AuthContext — Session-persisted JWT auth state, refresh token rotation, and API hooks
 * Owner: M01, A02 | Used by: main.jsx, LoginPage, ProtectedRoute, Nav, MyAppointmentsPage
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { buildUrl, setAuthHooks } from '../lib/api/request';

const KEY = 'medislot.auth';
const REFRESH_KEY = 'medislot.refresh';
const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

function load() {
  try { return JSON.parse(sessionStorage.getItem(KEY)) || { token: null, user: null }; }
  catch { return { token: null, user: null }; }
}

function loadRefresh() {
  try { return localStorage.getItem(REFRESH_KEY) || null; }
  catch { return null; }
}

export function AuthProvider({ children }) {
  const [state, setState] = useState(load);

  const login = useCallback((token, user, refreshToken) => {
    setState({ token, user });
    try { sessionStorage.setItem(KEY, JSON.stringify({ token, user })); } catch { /* storage unavailable */ }
    if (refreshToken) {
      try { localStorage.setItem(REFRESH_KEY, refreshToken); } catch { /* storage unavailable */ }
    }
  }, []);

  const logout = useCallback(() => {
    const rt = loadRefresh();
    if (rt) {
      fetch(buildUrl('/api/v1/auth/logout'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: rt }),
      }).catch(() => {});
    }
    setState({ token: null, user: null });
    try { sessionStorage.removeItem(KEY); } catch { /* storage unavailable */ }
    try { localStorage.removeItem(REFRESH_KEY); } catch { /* storage unavailable */ }
  }, []);

  const refresh = useCallback(async () => {
    const rt = loadRefresh();
    if (!rt) return false;
    const res = await fetch(buildUrl('/api/v1/auth/refresh'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: rt }),
    });
    if (!res.ok) return false;
    const data = await res.json().catch(() => null);
    if (!data?.token || !data?.user) return false;
    login(data.token, data.user, data.refreshToken);
    return true;
  }, [login]);

  useEffect(() => {
    setAuthHooks({ getToken: () => state.token, onRefresh: refresh, onUnauthorized: logout });
  }, [state.token, refresh, logout]);

  const value = useMemo(() => ({ user: state.user, token: state.token, role: state.user?.role || null, login, logout }), [state, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
