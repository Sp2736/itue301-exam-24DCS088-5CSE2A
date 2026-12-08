/**
 * ModulesRegistry — Single source of truth for navigation items and protected routes
 * Owner: M01, A01 | Used by: App.jsx, Nav.jsx
 */
export const MODULES = [
  { id: 'M01', key: 'auth', path: '/', label: 'Login', icon: '🔑', nav: false, auth: false },
  { id: 'M03', key: 'book', path: '/book', label: 'Book', icon: '📅', nav: true, auth: true, roles: ['patient'] },
  { id: 'M04', key: 'my-appointments', path: '/my-appointments', label: 'My Appointments', icon: '📋', nav: true, auth: true, roles: ['patient', 'doctor'] },
  { id: 'M05', key: 'doctor', path: '/doctor', label: 'Doctor Panel', icon: '🩺', nav: true, auth: true, roles: ['doctor'] },
  { id: 'A01', key: 'admin', path: '/admin/*', navPath: '/admin', label: 'Admin', icon: '🛠', nav: true, auth: true, roles: ['admin'] },
];
