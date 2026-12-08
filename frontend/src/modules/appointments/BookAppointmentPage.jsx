/**
 * BookAppointmentPage — Controlled booking form with live render-derived payable fee
 * Owner: M03 | Used by: App.jsx
 */
import { useState } from 'react';
import { Button, Card, ErrorState, Icon, Input, Skeleton, useToast } from '../../components/ui';
import PayDummyModal from '../../components/PayDummyModal';
import { bookAppointment } from '../../lib/api/appointments';
import { TIME_SLOTS, VISIT_TYPES, computeFee } from '../../lib/format';
import { useDoctors } from './useDoctors';

const EMPTY = { doctorId: '', date: '', timeSlot: '', visitType: 'in-person' };
const today = () => new Date().toISOString().slice(0, 10);
const VISIT_LABELS = { 'in-person': 'In-person', video: 'Video (20% off)' };

export default function BookAppointmentPage() {
  const { doctors, loading, error, reload } = useDoctors();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [bookedAppt, setBookedAppt] = useState(null);
  const [payOpen, setPayOpen] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setVal = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const onChipKey = (idx, list, key) => (e) => {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = list[(idx + dir + list.length) % list.length];
    setVal(key, next);
    e.currentTarget.parentElement?.children[(idx + dir + list.length) % list.length]?.focus();
  };
  const doctor = doctors.find((d) => d._id === form.doctorId);
  const fee = doctor ? computeFee(doctor.consultationFee, form.visitType) : null; // derived, not state
  const ready = form.doctorId && form.date && form.timeSlot;

  async function onSubmit(e) {
    e.preventDefault();
    setSubmitting(true); setServerError(''); setBookedAppt(null);
    try {
      const res = await bookAppointment(form); // fee is never sent
      setBookedAppt(res.data);
      toast('Appointment booked.', 'success');
      setForm(EMPTY);
    } catch (err) { setServerError(err.message); }
    finally { setSubmitting(false); }
  }

  if (loading) return <Skeleton lines={5} />;
  if (error) return <ErrorState message="Unable to load doctors. Please try again." onRetry={reload} />;

  return (
    <Card as="section" size="lg" className="book-card">
      <h1>Book an appointment</h1>
      <form className="stack" onSubmit={onSubmit}>
        <div className="book-grid">
          <div className="stack">
            <Input as="select" label="Doctor" value={form.doctorId} onChange={set('doctorId')} required>
              <option value="">Select a doctor</option>
              {doctors.map((d) => (
                <option key={d._id} value={d._id} disabled={!d.isAvailable}>
                  {d.name} · {d.specialization}{d.isAvailable ? '' : ' (unavailable)'}
                </option>
              ))}
            </Input>
            <Input label="Date" type="date" min={today()} value={form.date} onChange={set('date')} required />
          </div>
          <div className="stack">
            <div className="field">
              <label id="slot-lbl">Time slot</label>
              <div className="chips" role="radiogroup" aria-labelledby="slot-lbl">
                {TIME_SLOTS.map((t, idx) => (
                  <button key={t} type="button" role="radio" aria-checked={form.timeSlot === t} className={`chip ${form.timeSlot === t ? 'chip--active' : ''}`} onClick={() => setVal('timeSlot', t)} onKeyDown={onChipKey(idx, TIME_SLOTS, 'timeSlot')}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <label id="visit-lbl">Visit type</label>
              <div className="segmented" role="radiogroup" aria-labelledby="visit-lbl">
                {VISIT_TYPES.map((v, idx) => (
                  <button key={v} type="button" role="radio" aria-checked={form.visitType === v} className={`segmented__btn ${form.visitType === v ? 'segmented__btn--active' : ''}`} onClick={() => setVal('visitType', v)} onKeyDown={onChipKey(idx, VISIT_TYPES, 'visitType')}>
                    {VISIT_LABELS[v]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="fee-panel" aria-live="polite">
          <span className="fee-panel__label">Payable fee:</span>
          <span className="fee-panel__amount">₹{fee ?? '___'}</span>
        </div>
        {serverError && (
          <p className="status-panel status-panel--error" role="alert">
            <span><Icon name="alert" size={16} /> {serverError}</span>
          </p>
        )}
        {bookedAppt && (
          <div className="status-panel status-panel--success" role="status">
            <span className="row"><Icon name="check" size={18} /> Booked. Your appointment number is <strong>{bookedAppt.appointmentNo}</strong>.</span>
            <Button variant="secondary" onClick={() => setPayOpen(true)}>Pay ₹{bookedAppt.fee}</Button>
          </div>
        )}
        <div className="book-actions">
          <Button type="submit" disabled={!ready || submitting}>{submitting ? 'Booking…' : 'Book appointment'}</Button>
        </div>
      </form>
      <PayDummyModal open={payOpen} appointment={bookedAppt} onSuccess={() => toast('Payment recorded.', 'success')} onClose={() => setPayOpen(false)} />
    </Card>
  );
}
