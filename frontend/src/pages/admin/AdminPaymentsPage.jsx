/**
 * AdminPaymentsPage — Paginated payments oversight with refund and cash mark-paid actions
 * Owner: A07 | Used by: AdminPanel
 */
import { useState } from 'react';
import { Badge, Button, Card, ErrorState, Input, Skeleton, useToast } from '../../components/ui';
import DemoBanner from '../../components/DemoBanner';
import DataTable from '../../components/admin/DataTable';
import Pagination from '../../components/admin/Pagination';
import SearchBar from '../../components/admin/SearchBar';
import { usePaginatedFetch } from '../../hooks/usePaginatedFetch';
import { apiFetch } from '../../lib/api';

export default function AdminPaymentsPage() {
  const toast = useToast();
  const [params, setParams] = useState({ page: 1, limit: 10, status: '', method: '', q: '' });
  const { data, meta, loading, error, reload } = usePaginatedFetch('/api/v1/admin/payments', params);

  async function doRefund(p) {
    try {
      await apiFetch(`/api/v1/admin/payments/${p._id}/refund`, { method: 'POST' });
      toast('Payment refunded.', 'success');
      reload();
    } catch (err) { toast(err.message, 'error'); }
  }

  async function doMarkPaid(p) {
    try {
      await apiFetch(`/api/v1/admin/payments/${p._id}/mark-paid`, { method: 'PATCH' });
      toast('Cash payment marked paid.', 'success');
      reload();
    } catch (err) { toast(err.message, 'error'); }
  }

  const columns = [
    { key: 'transactionId', label: 'Transaction', render: (p) => p.transactionId || '-' },
    { key: 'appointment', label: 'Appointment', render: (p) => p.appointmentId?.appointmentNo || '-' },
    { key: 'patient', label: 'Patient', render: (p) => p.patientId?.name || '-' },
    { key: 'amount', label: 'Amount', render: (p) => `₹${p.amount}` },
    { key: 'method', label: 'Method' },
    { key: 'status', label: 'Status', render: (p) => <Badge>{p.status}</Badge> },
    {
      key: 'actions', label: 'Actions',
      render: (p) => (
        <div className="row">
          {p.status === 'paid' && <Button variant="danger" onClick={() => doRefund(p)}>Refund</Button>}
          {p.method === 'cash-at-clinic' && p.status === 'pending' && (
            <Button variant="secondary" onClick={() => doMarkPaid(p)}>Mark paid</Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <section className="stack">
      <h1>Payments</h1>
      <DemoBanner />
      <Card className="stack">
        <div className="grid">
          <SearchBar label="Search" placeholder="Appointment ref or TXN id" value={params.q} onChange={(q) => setParams((p) => ({ ...p, q, page: 1 }))} />
          <Input as="select" label="Status" value={params.status} onChange={(e) => setParams((p) => ({ ...p, status: e.target.value, page: 1 }))}>
            <option value="">All</option><option value="pending">pending</option><option value="paid">paid</option><option value="failed">failed</option><option value="refunded">refunded</option>
          </Input>
          <Input as="select" label="Method" value={params.method} onChange={(e) => setParams((p) => ({ ...p, method: e.target.value, page: 1 }))}>
            <option value="">All</option><option value="card">card</option><option value="upi">upi</option><option value="cash-at-clinic">cash-at-clinic</option>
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
