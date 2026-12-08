// Single registry: nav and routes both read this. One line per module screen.
// auth: needs a token. roles: allowed roles (omit = any logged-in user).
export const MODULES = [
  { id: 'M01', key: 'auth', path: '/', label: 'Login', icon: '🔑', nav: false, auth: false },
  { id: 'M03', key: 'book', path: '/book', label: 'Book', icon: '📅', nav: true, auth: true, roles: ['patient'] },
  { id: 'M04', key: 'my-appointments', path: '/my-appointments', label: 'My Appointments', icon: '📋', nav: true, auth: true, roles: ['patient', 'doctor'] },
  { id: 'M05', key: 'doctor', path: '/doctor', label: 'Doctor Panel', icon: '🩺', nav: true, auth: true, roles: ['doctor'] },
];
