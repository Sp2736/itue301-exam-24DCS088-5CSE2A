/**
 * BookAppointmentPage — Controlled booking form with live render-derived payable fee
 * Owner: M03 | Used by: App.jsx
 */
import { useState } from 'react';
import { Button, Card, ErrorState, Input, Skeleton, useToast } from '../../components/ui';
import { bookAppointment } from '../../lib/api/appointments';
import { TIME_SLOTS, VISIT_TYPES, computeFee } from '../../lib/format';
import { useDoctors } from './useDoctors';

const EMPTY = { doctorId: '', date: '', timeSlot: '', visitType: 'in-person' };
const today = () => new Date().toISOString().slice(0, 10);

export default function BookAppointmentPage() {
  const { doctors, loading, error, reload } = useDoctors();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [bookedNo, setBookedNo] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const doctor = doctors.find((d) => d._id === form.doctorId);
  const fee = doctor ? computeFee(doctor.consultationFee, form.visitType) : null; // derived, not state
  const ready = form.doctorId && form.date && form.timeSlot;

  async function onSubmit(e) {
    e.preventDefault();
    setSubmitting(true); setServerError(''); setBookedNo('');
    try {
      const res = await bookAppointment(form); // fee is never sent
      setBookedNo(res.data.appointmentNo);
      toast('Appointment booked.', 'success');
      setForm(EMPTY);
    } catch (err) { setServerError(err.message); }
    finally { setSubmitting(false); }
  }

  if (loading) return <Skeleton lines={4} />;
  if (error) return <ErrorState message="Unable to load doctors. Please try again." onRetry={reload} />;

  return (
    <Card as="section" className="auth-card">
      <h1>Book an appointment</h1>
      <form className="stack" onSubmit={onSubmit}>
        <Input as="select" label="Doctor" value={form.doctorId} onChange={set('doctorId')} required>
          <option value="">Select a doctor</option>
          {doctors.map((d) => (
            <option key={d._id} value={d._id} disabled={!d.isAvailable}>
              {d.name} · {d.specialization}{d.isAvailable ? '' : ' (unavailable)'}
            </option>
          ))}
        </Input>
        <Input label="Date" type="date" min={today()} value={form.date} onChange={set('date')} required />
        <Input as="select" label="Time slot" value={form.timeSlot} onChange={set('timeSlot')} required>
          <option value="">Select a time</option>
          {TIME_SLOTS.map((t) => <option key={t} value={t}>{t}</option>)}
        </Input>
        <Input as="select" label="Visit type" value={form.visitType} onChange={set('visitType')}>
          {VISIT_TYPES.map((v) => <option key={v} value={v}>{v}</option>)}
        </Input>
        <p className="fee" aria-live="polite">Payable fee: ₹{fee ?? '___'}</p>
        {serverError && <p className="field__error" role="alert">{serverError}</p>}
        {bookedNo && <p role="status">Booked. Your appointment number is <strong>{bookedNo}</strong>.</p>}
        <Button type="submit" block disabled={!ready || submitting}>{submitting ? 'Booking…' : 'Book appointment'}</Button>
      </form>
    </Card>
  );
}
