/**
 * AdminAppointmentsPage — Searchable, paginated appointments table with reschedule, cancel, and status actions
 * Owner: A05 | Used by: AdminPanel
 */
import { useState } from 'react';
import { Badge, Button, Card, ErrorState, Input, Modal, Skeleton, useToast } from '../../components/ui';
import DataTable from '../../components/admin/DataTable';
import Pagination from '../../components/admin/Pagination';
import SearchBar from '../../components/admin/SearchBar';
import RescheduleModal from '../../components/RescheduleModal';
import { usePaginatedFetch } from '../../hooks/usePaginatedFetch';
import { apiFetch } from '../../lib/api';
import { STATUS_COLORS, STATUSES, VISIT_TYPES, formatDate } from '../../lib/format';
import { useDoctors } from '../../modules/appointments/useDoctors';

export default function AdminAppointmentsPage() {
  const toast = useToast();
  const { doctors } = useDoctors();
  const [params, setParams] = useState({ page: 1, limit: 10, q: '', status: '', doctorId: '', visitType: '', from: '', to: '' });
  const { data, meta, loading, error, reload } = usePaginatedFetch('/api/v1/admin/appointments', params);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [detail, setDetail] = useState(null);

  async function doCancel(a) {
    try {
      await apiFetch(`/api/v1/admin/appointments/${a._id}/cancel`, { method: 'PATCH' });
      toast('Appointment cancelled.', 'success');
      reload();
    } catch (err) { toast(err.message, 'error'); }
  }

  async function doAdvance(a) {
    try {
      const res = await apiFetch(`/api/v1/admin/appointments/${a._id}/status`, { method: 'PATCH' });
      toast(`Status updated to ${res.data.status}.`, 'success');
      reload();
    } catch (err) { toast(err.message, 'error'); }
  }

  const columns = [
    { key: 'appointmentNo', label: 'Ref', render: (a) => <Button variant="secondary" onClick={() => setDetail(a)}>{a.appointmentNo}</Button> },
    { key: 'patient', label: 'Patient', render: (a) => a.patientId?.name || 'Patient' },
    { key: 'doctor', label: 'Doctor', render: (a) => a.doctorId?.name || 'Removed doctor' },
    { key: 'when', label: 'Date / Slot', render: (a) => `${formatDate(a.date)} ${a.timeSlot}` },
    { key: 'visitType', label: 'Type' },
    { key: 'fee', label: 'Fee', render: (a) => `₹${a.fee}` },
    { key: 'status', label: 'Status', render: (a) => <Badge color={STATUS_COLORS[a.status]}>{a.status}</Badge> },
    {
      key: 'actions', label: 'Actions',
      render: (a) => (
        <div className="row">
          {a.status === 'booked' && <Button variant="secondary" onClick={() => setRescheduleTarget(a)}>Reschedule</Button>}
          {a.status === 'booked' && <Button variant="danger" onClick={() => doCancel(a)}>Cancel</Button>}
          {['booked', 'checked-in', 'in-consultation'].includes(a.status) && (
            <Button variant="secondary" onClick={() => doAdvance(a)}>Advance</Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <section className="stack">
      <h1>Appointments</h1>
      <Card className="stack">
        <div className="grid">
          <SearchBar label="Search" placeholder="Ref, patient name/email" value={params.q} onChange={(q) => setParams((p) => ({ ...p, q, page: 1 }))} />
          <Input as="select" label="Status" value={params.status} onChange={(e) => setParams((p) => ({ ...p, status: e.target.value, page: 1 }))}>
            <option value="">All</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Input>
          <Input as="select" label="Doctor" value={params.doctorId} onChange={(e) => setParams((p) => ({ ...p, doctorId: e.target.value, page: 1 }))}>
            <option value="">All doctors</option>
            {doctors.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
          </Input>
          <Input as="select" label="Visit type" value={params.visitType} onChange={(e) => setParams((p) => ({ ...p, visitType: e.target.value, page: 1 }))}>
            <option value="">All</option>
            {VISIT_TYPES.map((v) => <option key={v} value={v}>{v}</option>)}
          </Input>
          <Input label="From" type="date" value={params.from} onChange={(e) => setParams((p) => ({ ...p, from: e.target.value, page: 1 }))} />
          <Input label="To" type="date" value={params.to} onChange={(e) => setParams((p) => ({ ...p, to: e.target.value, page: 1 }))} />
        </div>
        {loading && <Skeleton lines={4} />}
        {!loading && error && <ErrorState message={error} onRetry={reload} />}
        {!loading && !error && <DataTable columns={columns} rows={data} />}
        <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} onPage={(page) => setParams((p) => ({ ...p, page }))} />
      </Card>
      <RescheduleModal open={!!rescheduleTarget} appointment={rescheduleTarget} onSuccess={() => { toast('Rescheduled.', 'success'); reload(); }} onClose={() => setRescheduleTarget(null)} />
      <Modal open={!!detail} title={detail?.appointmentNo || 'Appointment'} onClose={() => setDetail(null)}>
        {detail && (
          <div className="stack">
            <p><strong>Patient:</strong> {detail.patientId?.name} ({detail.patientId?.email})</p>
            <p><strong>Doctor:</strong> {detail.doctorId?.name || 'Removed doctor'} ({detail.doctorId?.specialization || '-'})</p>
            <p><strong>Schedule:</strong> {formatDate(detail.date)} at {detail.timeSlot} ({detail.visitType})</p>
            <p><strong>Fee:</strong> ₹{detail.fee} · <strong>Status:</strong> {detail.status}</p>
          </div>
        )}
      </Modal>
    </section>
  );
}
