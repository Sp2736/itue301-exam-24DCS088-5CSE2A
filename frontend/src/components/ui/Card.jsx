/**
 * Card — Surface container primitive with border and shadow
 * Owner: M01 | Used by: Pages, AppointmentCard, EmptyState
 */
export default function Card({ as: Tag = 'div', className = '', ...rest }) {
  return <Tag className={`card ${className}`} {...rest} />;
}
