/**
 * DoctorPanel — Lazy-loaded doctor console with linked schedule queue and availability toggle
 * Owner: M02, M05, A04 | Used by: App.jsx
 */
import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, ErrorState, Input, Skeleton, useToast } from '../../components/ui';
import { advanceStatus } from '../../lib/api/appointments';
import { toggleAvailability } from '../../lib/api/doctors';
import { apiFetch } from '../../lib/api';
import { STATUS_COLORS } from '../../lib/format';
import { useDoctors } from '../appointments/useDoctors';

export default function DoctorPanel() {
  const { doctors, loading, error, reload, patchLocal } = useDoctors();
  const toast = useToast();
  const [linkedDoc, setLinkedDoc] = useState(null);
  const [queue, setQueue] = useState([]);
  const [unlinked, setUnlinked] = useState(false);
  const [appointmentId, setAppointmentId] = useState('');
  const [advancing, setAdvancing] = useState(false);
  const [statusError, setStatusError] = useState('');
  const [updatedAppt, setUpdatedAppt] = useState(null);
  const [togglingId, setTogglingId] = useState('');

  const loadQueue = useCallback(async () => {
    try {
      const res = await apiFetch('/api/v1/doctor/appointments');
      setLinkedDoc(res.doctor);
      setQueue(res.data || []);
      setUnlinked(false);
    } catch (err) {
      if (err.status === 404) setUnlinked(true);
    }
  }, []);

  useEffect(() => { loadQueue(); }, [loadQueue]);

  async function onAdvanceId(id) {
    setAdvancing(true); setStatusError('');
    try {
      const res = await advanceStatus(id);
      setUpdatedAppt(res.data);
      setQueue((q) => q.map((a) => (a._id === id ? { ...a, status: res.data.status } : a)));
      toast(`Status updated to ${res.data.status}.`, 'success');
    } catch (err) {
      setStatusError(err.message);
      toast(err.message, 'error');
    } finally { setAdvancing(false); }
  }

  async function onToggleDoctor(id) {
    setTogglingId(id);
    try {
      const res = await toggleAvailability(id);
      patchLocal(res.data);
      if (linkedDoc && linkedDoc._id === id) setLinkedDoc(res.data);
      toast(`${res.data.name} marked ${res.data.isAvailable ? 'available' : 'unavailable'}.`, 'success');
    } catch (err) { toast(err.message, 'error'); }
    finally { setTogglingId(''); }
  }

  return (
    <section className="stack">
      <div className="page-head"><h1>Doctor panel</h1></div>
      {unlinked && <p className="demo-banner">Ask an admin to link your account to a doctor profile for your personal queue.</p>}

      {linkedDoc && (
        <Card as="section" className="stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div>
              <h2>{linkedDoc.name} · {linkedDoc.specialization}</h2>
              <Badge color={linkedDoc.isAvailable ? 'var(--status-completed)' : 'var(--status-cancelled)'}>
                {linkedDoc.isAvailable ? 'Available' : 'Unavailable'}
              </Badge>
            </div>
            <Button disabled={togglingId === linkedDoc._id} onClick={() => onToggleDoctor(linkedDoc._id)}>
              {linkedDoc.isAvailable ? 'Mark unavailable' : 'Mark available'}
            </Button>
          </div>
          <h3>Today&apos;s queue</h3>
          {!queue.length ? <p className="appt__meta">No appointments scheduled for today.</p> : (
            <div className="grid">
              {queue.map((a) => (
                <Card key={a._id} as="article">
                  <div className="appt__top">
                    <strong>{a.timeSlot} · {a.patientId?.name || 'Patient'}</strong>
                    <Badge color={STATUS_COLORS[a.status]}>{a.status}</Badge>
                  </div>
                  <p className="appt__meta">Ref: {a.appointmentNo}</p>
                  {['booked', 'checked-in', 'in-consultation'].includes(a.status) && (
                    <Button disabled={advancing} onClick={() => onAdvanceId(a._id)}>Advance status</Button>
                  )}
                </Card>
              ))}
            </div>
          )}
        </Card>
      )}

      <Card as="section">
        <h2>Status updates</h2>
        <p className="appt__meta">Forward-only flow: booked → checked-in → in-consultation → completed.</p>
        <form className="stack" onSubmit={(e) => { e.preventDefault(); if (appointmentId.trim()) onAdvanceId(appointmentId.trim()); }}>
          <Input label="Appointment ID" placeholder="Paste MongoDB appointment _id" value={appointmentId} onChange={(e) => setAppointmentId(e.target.value)} required />
          {statusError && <p className="field__error" role="alert">{statusError}</p>}
          <Button type="submit" disabled={!appointmentId.trim() || advancing}>{advancing ? 'Updating…' : 'Advance status'}</Button>
        </form>
        {updatedAppt && (
          <div className="appt__foot" style={{ marginTop: 'var(--space-4)' }} role="status">
            <span>Ref: <strong>{updatedAppt.appointmentNo}</strong></span>
            <Badge color={STATUS_COLORS[updatedAppt.status]}>{updatedAppt.status}</Badge>
          </div>
        )}
      </Card>

      {!linkedDoc && (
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
                    <Badge color={d.isAvailable ? 'var(--status-completed)' : 'var(--status-cancelled)'}>{d.isAvailable ? 'Available' : 'Unavailable'}</Badge>
                  </div>
                  <p className="appt__meta">{d.specialization} · ₹{d.consultationFee}</p>
                  <Button variant={d.isAvailable ? 'secondary' : 'primary'} disabled={togglingId === d._id} onClick={() => onToggleDoctor(d._id)}>
                    {togglingId === d._id ? 'Updating…' : d.isAvailable ? 'Mark unavailable' : 'Mark available'}
                  </Button>
                </Card>
              ))}
            </div>
          )}
        </Card>
      )}
    </section>
  );
}
