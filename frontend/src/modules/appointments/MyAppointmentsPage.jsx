/**
 * MyAppointmentsPage — Patient appointment list with client-side filters and cancel
 * Owner: M04 | Used by: App.jsx
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, Input, Skeleton, useToast } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { STATUSES, VISIT_TYPES } from '../../lib/format';
import AppointmentCard from './AppointmentCard';
import { useMyAppointments } from './useMyAppointments';

export default function MyAppointmentsPage() {
  const { role } = useAuth();
  const isDoctor = role === 'doctor';
  const { items, loading, error, reload, cancel } = useMyAppointments(!isDoctor);
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [visit, setVisit] = useState('');

  if (isDoctor) {
    return (
      <section>
        <div className="page-head"><h1>My appointments</h1></div>
        <EmptyState
          title="Patient view only"
          message="Use the Doctor Panel to manage availability and advance appointment statuses."
          action={<Link to="/doctor">Go to Doctor Panel</Link>}
        />
      </section>
    );
  }

  // Filters combine client-side on the fetched array.
  const shown = items.filter((a) => (!status || a.status === status) && (!visit || a.visitType === visit));

  // Card calls onCancel(appointmentNo); map it back to the record id.
  async function onCancel(appointmentNo) {
    const target = items.find((a) => a.appointmentNo === appointmentNo);
    try {
      await cancel(target._id);
      toast('Appointment cancelled.', 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  }

  return (
    <section>
      <div className="page-head"><h1>My appointments</h1></div>
      <div className="filters">
        <Input as="select" label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </Input>
        <Input as="select" label="Visit type" value={visit} onChange={(e) => setVisit(e.target.value)}>
          <option value="">All visit types</option>
          {VISIT_TYPES.map((v) => <option key={v} value={v}>{v}</option>)}
        </Input>
      </div>
      {loading && <Skeleton lines={4} />}
      {!loading && error && <ErrorState message={error} onRetry={reload} />}
      {!loading && !error && shown.length === 0 && (
        <EmptyState title="No appointments found" message="Book a slot or change the filters." action={<Link to="/book">Book an appointment</Link>} />
      )}
      {!loading && !error && shown.length > 0 && (
        <div className="grid">
          {shown.map((a) => (
            <AppointmentCard
              key={a._id}
              appointmentNo={a.appointmentNo}
              doctorName={a.doctorId?.name || 'Removed doctor'}
              date={a.date}
              timeSlot={a.timeSlot}
              visitType={a.visitType}
              status={a.status}
              fee={a.fee}
              onCancel={onCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
