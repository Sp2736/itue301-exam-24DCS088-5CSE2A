/**
 * PayDummyModal — Dummy payment modal supporting card, UPI, and cash-at-clinic
 * Owner: A07 | Used by: BookAppointmentPage, MyAppointmentsPage
 */
import { useState } from 'react';
import { Button, Input, Modal } from './ui';
import DemoBanner from './DemoBanner';
import { apiFetch } from '../lib/api';

export default function PayDummyModal({ open, appointment, onSuccess, onClose }) {
  const [method, setMethod] = useState('card');
  const [last4, setLast4] = useState('4242');
  const [upiId, setUpiId] = useState('patient@upi');
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit(e) {
    e.preventDefault();
    setPaying(true); setError('');
    try {
      const body = { appointmentId: appointment._id, method };
      if (method === 'card') body.last4 = last4.slice(-4);
      if (method === 'upi') body.upiId = upiId;
      const res = await apiFetch('/api/v1/payments', { method: 'POST', body });
      onSuccess(res.data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setPaying(false);
    }
  }

  return (
    <Modal open={open} title={`Pay ₹${appointment?.fee ?? ''} (${appointment?.appointmentNo || ''})`} onClose={onClose}>
      <div className="stack">
        <DemoBanner />
        <p className="field__hint">Test inputs: card last4 <code>4242</code> succeeds, <code>0002</code> declines; UPI <code>fail@dummy</code> declines.</p>
        <form className="stack" onSubmit={onSubmit}>
          <Input as="select" label="Method" value={method} onChange={(e) => setMethod(e.target.value)}>
            <option value="card">Card</option>
            <option value="upi">UPI</option>
            <option value="cash-at-clinic">Pay at clinic</option>
          </Input>
          {method === 'card' && (
            <Input label="Card last 4 digits" maxLength={4} value={last4} onChange={(e) => setLast4(e.target.value)} required />
          )}
          {method === 'upi' && (
            <Input label="UPI ID" value={upiId} onChange={(e) => setUpiId(e.target.value)} required />
          )}
          {error && <p className="field__error" role="alert">{error}</p>}
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={paying}>{paying ? 'Processing…' : `Pay ₹${appointment?.fee ?? ''}`}</Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
