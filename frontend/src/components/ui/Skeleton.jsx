/**
 * Skeleton — Inset loading placeholder lines or card grid with aria-busy status
 * Owner: M01 | Used by: Pages, App
 */
export default function Skeleton({ lines = 3, variant = 'lines', cards = 3 }) {
  if (variant === 'cards') {
    return (
      <div className="grid" aria-busy="true" aria-label="Loading">
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className="card stack">
            <div className="skeleton" style={{ width: '65%' }} />
            <div className="skeleton" style={{ width: '85%' }} />
            <div className="skeleton" style={{ width: '45%' }} />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="stack" aria-busy="true" aria-label="Loading">
      {Array.from({ length: lines }, (_, i) => <div key={i} className="skeleton" style={{ width: `${100 - i * 15}%` }} />)}
    </div>
  );
}
