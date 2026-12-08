/**
 * Badge — Pill status or tag indicator
 * Owner: M01 | Used by: AppointmentCard, DoctorPanel
 */
export default function Badge({ color = '', outline = false, children }) {
  return <span className={`badge ${outline ? 'badge--outline' : ''}`} style={color ? { background: color } : undefined}>{children}</span>;
}
