/**
 * Pagination — Previous/Next controls for paginated lists
 * Owner: A03 | Used by: Admin pages, NotificationsPage
 */
import { Button } from '../ui';

export default function Pagination({ page, totalPages, total, onPage }) {
  if (totalPages <= 1 && !total) return null;
  return (
    <div className="row" style={{ justifyContent: 'space-between', marginTop: 'var(--space-3)' }}>
      <span className="field__hint">Page {page} of {totalPages} ({total} total)</span>
      <div className="row">
        <Button variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
        <Button variant="secondary" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Next</Button>
      </div>
    </div>
  );
}
