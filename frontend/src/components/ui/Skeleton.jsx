/**
 * Skeleton — Loading placeholder lines with aria-busy status
 * Owner: M01 | Used by: Pages, App
 */
export default function Skeleton({ lines = 3 }) {
  return (
    <div className="stack" aria-busy="true" aria-label="Loading">
      {Array.from({ length: lines }, (_, i) => <div key={i} className="skeleton" style={{ width: `${100 - i * 15}%` }} />)}
    </div>
  );
}
