/**
 * MyAppointmentsPage — Patient appointment list with filters, cancel, reschedule, and payment status
 * Owner: M04, A05, A07 | Used by: App.jsx
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, EmptyState, ErrorState, Input, Skeleton, useToast } from '../../components/ui';
import PayDummyModal from '../../components/PayDummyModal';
import PaymentBadge from '../../components/PaymentBadge';
import RescheduleModal from '../../components/RescheduleModal';
import { useAuth } from '../../context/AuthContext';
import { apiFetch } from '../../lib/api';
import { STATUSES, VISIT_TYPES } from '../../lib/format';
import AppointmentCard from './AppointmentCard';
import { useMyAppointments } from './useMyAppointments';

export default function MyAppointmentsPage() {
  const { role } = useAuth();
  const isDoctor = role === 'doctor';
  const { items, loading, error, reload, cancel, patchItem } = useMyAppointments(!isDoctor);
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [visit, setVisit] = useState('');
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [payTarget, setPayTarget] = useState(null);
  const [payMap, setPayMap] = useState({});

  useEffect(() => {
    if (isDoctor) return;
    apiFetch('/api/v1/payments/my?limit=50')
      .then((res) => {
        const next = {};
        for (const p of res.data || []) {
          const aid = p.appointmentId?._id || p.appointmentId;
          if (aid && (!next[aid] || p.status === 'paid' || p.status === 'refunded')) next[aid] = p.status;
        }
        setPayMap(next);
      })
      .catch(() => {});
  }, [isDoctor, items.length]);

  if (isDoctor) {
    return (
      <section>
        <div className="page-head"><h1>My appointments</h1></div>
        <EmptyState title="Patient view only" message="Use the Doctor Panel to manage availability and advance appointment statuses." action={<Link to="/doctor" className="btn">Go to Doctor Panel</Link>} />
      </section>
    );
  }

  const shown = items.filter((a) => (!status || a.status === status) && (!visit || a.visitType === visit));
  const hasFilters = Boolean(status || visit);

  async function onCancel(appointmentNo) {
    const target = items.find((a) => a.appointmentNo === appointmentNo);
    try {
      await cancel(target._id);
      if (payMap[target._id] === 'paid') setPayMap((m) => ({ ...m, [target._id]: 'refunded' }));
      toast('Appointment cancelled.', 'success');
    } catch (err) { toast(err.message, 'error'); }
  }

  function onReschedule(appointmentNo) {
    const target = items.find((a) => a.appointmentNo === appointmentNo);
    if (target) setRescheduleTarget(target);
  }

  return (
    <section>
      <div className="page-head">
        <h1>My appointments</h1>
        {!loading && !error && <p className="page-head__sub">{shown.length} of {items.length} appointments visible</p>}
      </div>
      <Card className="filters-card">
        <div className="filters">
          <Input as="select" label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Input>
          <Input as="select" label="Visit type" value={visit} onChange={(e) => setVisit(e.target.value)}>
            <option value="">All visit types</option>
            {VISIT_TYPES.map((v) => <option key={v} value={v}>{v}</option>)}
          </Input>
          {hasFilters && <Button variant="secondary" onClick={() => { setStatus(''); setVisit(''); }}>Clear filters</Button>}
        </div>
      </Card>
      {loading && <Skeleton variant="cards" cards={3} />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && shown.length === 0 && (
        <EmptyState title="No appointments found" message="Book a slot or change the filters." action={<Link to="/book" className="btn">Book an appointment</Link>} />
      )}
      {!loading && !error && shown.length > 0 && (
        <div className="grid">
          {shown.map((a) => (
            <div key={a._id} className="stack" style={{ gap: 'var(--space-2)' }}>
              <AppointmentCard appointmentNo={a.appointmentNo} doctorName={a.doctorId?.name || 'Removed doctor'} date={a.date} timeSlot={a.timeSlot} visitType={a.visitType} status={a.status} fee={a.fee} onCancel={onCancel} onReschedule={onReschedule} />
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <PaymentBadge status={payMap[a._id]} />
                {a.status === 'booked' && payMap[a._id] !== 'paid' && <Button variant="secondary" onClick={() => setPayTarget(a)}>Pay ₹{a.fee}</Button>}
              </div>
            </div>
          ))}
        </div>
      )}
      <RescheduleModal open={!!rescheduleTarget} appointment={rescheduleTarget} onSuccess={(updated) => { patchItem(updated); toast('Appointment rescheduled.', 'success'); }} onClose={() => setRescheduleTarget(null)} />
      <PayDummyModal open={!!payTarget} appointment={payTarget} onSuccess={(p) => { setPayMap((m) => ({ ...m, [payTarget._id]: p.status })); toast('Payment updated.', 'success'); }} onClose={() => setPayTarget(null)} />
    </section>
  );
}
