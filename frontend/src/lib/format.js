/**
 * Format — Date formatting, appointment enums, status colors, and fee computation
 * Owner: M03, M04 | Used by: BookAppointmentPage, MyAppointmentsPage, AppointmentCard, DoctorPanel
 */
export function formatDate(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}
export const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
export const VISIT_TYPES = ['in-person', 'video'];
export const STATUSES = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];
export const STATUS_COLORS = {
  booked: 'var(--status-booked)',
  'checked-in': 'var(--status-checked-in)',
  'in-consultation': 'var(--status-in-consultation)',
  completed: 'var(--status-completed)',
  cancelled: 'var(--status-cancelled)',
};
// Video visits get 20% off, rounded.
export const computeFee = (fee, visitType) => (visitType === 'video' ? Math.round(fee * 0.8) : fee);
