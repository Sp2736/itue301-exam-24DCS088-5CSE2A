/**
 * Card — Soft neumorphic container with raised-medium, raised-large, and quiet depths
 * Owner: M01 | Used by: Pages, AppointmentCard, EmptyState
 */
export default function Card({ as: Tag = 'div', size = 'md', interactive = false, quiet = false, className = '', ...rest }) {
  const mods = [
    'card',
    size === 'lg' ? 'card--lg' : '',
    interactive ? 'card--interactive' : '',
    quiet ? 'card--quiet' : '',
    className,
  ].filter(Boolean).join(' ');
  return <Tag className={mods} {...rest} />;
}
