/**
 * Toast — Transient notification provider and useToast hook with accessible status icons
 * Owner: M01 | Used by: main.jsx, Pages
 */
import { createContext, useCallback, useContext, useState } from 'react';
import Icon from './Icon';

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);
const TOAST_MS = 3500;
const TOAST_ICONS = { success: 'check', error: 'alert', info: 'info' };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), TOAST_MS);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.type}`}>
            <Icon name={TOAST_ICONS[t.type] || 'info'} size={18} />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
