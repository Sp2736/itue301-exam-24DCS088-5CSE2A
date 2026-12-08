/**
 * DoctorPanel — Lazy-loaded doctor console for status progression and availability toggle
 * Owner: M02, M05 | Used by: App.jsx
 */
import { useState } from 'react';
import { Badge, Button, Card, ErrorState, Input, Skeleton, useToast } from '../../components/ui';
import { advanceStatus } from '../../lib/api/appointments';
import { toggleAvailability } from '../../lib/api/doctors';
import { STATUS_COLORS } from '../../lib/format';
import { useDoctors } from '../appointments/useDoctors';

export default function DoctorPanel() {
  const { doctors, loading, error, reload, patchLocal } = useDoctors();
  const toast = useToast();
  const [appointmentId, setAppointmentId] = useState('');
  const [advancing, setAdvancing] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [updatedAppt, setUpdatedAppt] = useState(null);
  const [togglingId, setTogglingId] = useState('');

  async function onAdvance(e) {
    e.preventDefault();
    const id = appointmentId.trim();
    if (!id) return;
    setAdvancing(true);
    setStatusError('');
    try {
      const res = await advanceStatus(id);
      setUpdatedAppt(res.data);
      toast(`Status updated to ${res.data.status}.`, 'success');
    } catch (err) {
      setStatusError(err.message);
    } finally {
      setAdvancing(false);
    }
  }

  async function onToggleDoctor(id) {
    setTogglingId(id);
    try {
      const res = await toggleAvailability(id);
      patchLocal(res.data);
      toast(`${res.data.name} marked ${res.data.isAvailable ? 'available' : 'unavailable'}.`, 'success');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setTogglingId('');
    }
  }

  return (
    <section className="stack">
      <div className="page-head"><h1>Doctor panel</h1></div>

      <Card as="section">
        <h2>Status updates</h2>
        <p className="appt__meta">Forward-only flow: booked → checked-in → in-consultation → completed.</p>
        <form className="stack" onSubmit={onAdvance}>
          <Input
            label="Appointment ID"
            placeholder="Paste MongoDB appointment _id"
            value={appointmentId}
            onChange={(e) => setAppointmentId(e.target.value)}
            required
          />
          {statusError && <p className="field__error" role="alert">{statusError}</p>}
          <Button type="submit" disabled={!appointmentId.trim() || advancing}>
            {advancing ? 'Updating…' : 'Advance status'}
          </Button>
        </form>
        {updatedAppt && (
          <div className="appt__foot" style={{ marginTop: 'var(--space-4)' }} role="status">
            <span>Ref: <strong>{updatedAppt.appointmentNo}</strong></span>
            <Badge color={STATUS_COLORS[updatedAppt.status]}>{updatedAppt.status}</Badge>
          </div>
        )}
      </Card>

      <Card as="section">
        <h2>Doctor availability</h2>
        {loading && <Skeleton lines={3} />}
        {!loading && error && <ErrorState message="Unable to load doctors. Please try again." onRetry={reload} />}
        {!loading && !error && (
          <div className="grid">
            {doctors.map((d) => (
              <Card key={d._id} as="article">
                <div className="appt__top">
                  <h3>{d.name}</h3>
                  <Badge color={d.isAvailable ? 'var(--status-completed)' : 'var(--status-cancelled)'}>
                    {d.isAvailable ? 'Available' : 'Unavailable'}
                  </Badge>
                </div>
                <p className="appt__meta">{d.specialization} · ₹{d.consultationFee}</p>
                <Button
                  variant={d.isAvailable ? 'secondary' : 'primary'}
                  disabled={togglingId === d._id}
                  onClick={() => onToggleDoctor(d._id)}
                >
                  {togglingId === d._id ? 'Updating…' : d.isAvailable ? 'Mark unavailable' : 'Mark available'}
                </Button>
              </Card>
            ))}
          </div>
        )}
      </Card>
    </section>
  );
}
