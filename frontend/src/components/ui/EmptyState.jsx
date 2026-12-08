/**
 * EmptyState — Centred raised card with calm glyph well, title, guidance, and action
 * Owner: M01 | Used by: MyAppointmentsPage, NotFound
 */
import Icon from './Icon';

export default function EmptyState({ title, message = '', action = null, icon = 'empty' }) {
  return (
    <div className="state card card--lg">
      <div className="icon-well icon-well--lg"><Icon name={icon} size={26} /></div>
      <h2>{title}</h2>
      {message && <p>{message}</p>}
      {action && <div className="state__action">{action}</div>}
    </div>
  );
}
