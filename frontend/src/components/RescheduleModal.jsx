/**
 * RescheduleModal — Date and time-slot picker modal preserving original visit type and fee
 * Owner: A05 | Used by: MyAppointmentsPage, AdminAppointmentsPage
 */
import { useEffect, useState } from 'react';
import { Button, Input, Modal } from './ui';
import { TIME_SLOTS } from '../lib/format';
import { apiFetch } from '../lib/api';

const today = () => new Date().toISOString().slice(0, 10);

export default function RescheduleModal({ open, appointment, onSuccess, onClose }) {
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (appointment) {
      setDate(new Date(appointment.date).toISOString().slice(0, 10));
      setTimeSlot(appointment.timeSlot);
      setError('');
    }
  }, [appointment]);

  async function onSubmit(e) {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      const res = await apiFetch(`/api/v1/appointments/${appointment._id}/reschedule`, {
        method: 'PATCH',
        body: { date, timeSlot },
      });
      onSuccess(res.data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} title={`Reschedule ${appointment?.appointmentNo || ''}`} onClose={onClose}>
      <form className="stack" onSubmit={onSubmit}>
        <Input label="New date" type="date" min={today()} value={date} onChange={(e) => setDate(e.target.value)} required />
        <Input as="select" label="New time slot" value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
          {TIME_SLOTS.map((t) => <option key={t} value={t}>{t}</option>)}
        </Input>
        <p className="fee">Fee remains ₹{appointment?.fee}</p>
        {error && <p className="field__error" role="alert">{error}</p>}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Confirm reschedule'}</Button>
        </div>
      </form>
    </Modal>
  );
}
