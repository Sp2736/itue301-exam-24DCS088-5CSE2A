/**
 * NotificationsPage — User paginated notification inbox with mark-read controls
 * Owner: A06 | Used by: App.jsx
 */
import { useState } from 'react';
import { Badge, Button, Card, EmptyState, ErrorState, Skeleton, useToast } from '../components/ui';
import Pagination from '../components/admin/Pagination';
import { usePaginatedFetch } from '../hooks/usePaginatedFetch';
import { apiFetch } from '../lib/api';

export default function NotificationsPage() {
  const toast = useToast();
  const [params, setParams] = useState({ page: 1, limit: 10, unread: '' });
  const { data, meta, loading, error, reload } = usePaginatedFetch('/api/v1/notifications/my', params);

  async function markRead(id) {
    try {
      await apiFetch(`/api/v1/notifications/${id}/read`, { method: 'PATCH' });
      reload();
    } catch (err) { toast(err.message, 'error'); }
  }

  async function markAll() {
    try {
      await apiFetch('/api/v1/notifications/read-all', { method: 'PATCH' });
      toast('All marked read.', 'success');
      reload();
    } catch (err) { toast(err.message, 'error'); }
  }

  return (
    <section className="stack">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1>Notifications</h1>
        <div className="row">
          <Button variant="secondary" onClick={() => setParams((p) => ({ ...p, unread: p.unread ? '' : 'true', page: 1 }))}>
            {params.unread ? 'Show all' : 'Unread only'}
          </Button>
          <Button onClick={markAll}>Mark all read</Button>
        </div>
      </div>
      {loading && <Skeleton lines={4} />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && !data.length && <EmptyState title="No notifications" message="Updates on bookings and payments appear here." />}
      {!loading && !error && data.length > 0 && (
        <div className="stack">
          {data.map((n) => (
            <Card key={n._id} as="article">
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div>
                  <strong>{n.title}</strong> <Badge>{n.channel}</Badge> {!n.isRead && <Badge color="var(--status-booked)">New</Badge>}
                  <p className="appt__meta">{n.body}</p>
                </div>
                {!n.isRead && <Button variant="secondary" onClick={() => markRead(n._id)}>Mark read</Button>}
              </div>
            </Card>
          ))}
        </div>
      )}
      <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} onPage={(page) => setParams((p) => ({ ...p, page }))} />
    </section>
  );
}
