/**
 * AdminNotificationsPage — System-wide notification delivery log with channel/status/type filters
 * Owner: A06 | Used by: AdminPanel
 */
import { useState } from 'react';
import { Badge, Card, ErrorState, Input, Skeleton } from '../../components/ui';
import DataTable from '../../components/admin/DataTable';
import Pagination from '../../components/admin/Pagination';
import SearchBar from '../../components/admin/SearchBar';
import { usePaginatedFetch } from '../../hooks/usePaginatedFetch';

export default function AdminNotificationsPage() {
  const [params, setParams] = useState({ page: 1, limit: 10, channel: '', status: '', type: '', q: '' });
  const { data, meta, loading, error, reload } = usePaginatedFetch('/api/v1/admin/notifications', params);

  const columns = [
    { key: 'channel', label: 'Channel', render: (n) => <Badge>{n.channel}</Badge> },
    { key: 'type', label: 'Type' },
    { key: 'title', label: 'Title' },
    { key: 'to', label: 'To', render: (n) => n.to || '-' },
    { key: 'status', label: 'Status', render: (n) => <Badge color={n.status === 'failed' ? 'var(--color-danger)' : n.status === 'sent' ? 'var(--status-completed)' : undefined}>{n.status}</Badge> },
    { key: 'attempts', label: 'Attempts' },
  ];

  return (
    <section className="stack">
      <h1>Notifications</h1>
      <p className="demo-banner">Demo mode: SMS, email and payments are simulated.</p>
      <Card className="stack">
        <div className="grid">
          <SearchBar label="Search" placeholder="Title, body, recipient" value={params.q} onChange={(q) => setParams((p) => ({ ...p, q, page: 1 }))} />
          <Input as="select" label="Channel" value={params.channel} onChange={(e) => setParams((p) => ({ ...p, channel: e.target.value, page: 1 }))}>
            <option value="">All</option><option value="in-app">in-app</option><option value="sms">sms</option><option value="email">email</option>
          </Input>
          <Input as="select" label="Status" value={params.status} onChange={(e) => setParams((p) => ({ ...p, status: e.target.value, page: 1 }))}>
            <option value="">All</option><option value="queued">queued</option><option value="sent">sent</option><option value="failed">failed</option>
          </Input>
        </div>
        {loading && <Skeleton lines={4} />}
        {!loading && error && <ErrorState message={error} onRetry={reload} />}
        {!loading && !error && <DataTable columns={columns} rows={data} />}
        <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} onPage={(page) => setParams((p) => ({ ...p, page }))} />
      </Card>
    </section>
  );
}
