/**
 * useMyAppointments — Loads patient appointments and handles local cancel updates
 * Owner: M04 | Used by: MyAppointmentsPage
 */
import { useCallback, useEffect, useState } from 'react';
import { cancelAppointment, getMyAppointments } from '../../lib/api/appointments';

// Fetches once; cancel updates local state from the response (no re-fetch).
export function useMyAppointments(enabled = true) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      setItems((await getMyAppointments()).data);
    } catch {
      setError('Unable to load your appointments. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => { load(); }, [load]);

  const cancel = useCallback(async (id) => {
    const res = await cancelAppointment(id);
    setItems((list) => list.map((a) => (a._id === id ? { ...a, ...res.data } : a)));
  }, []);

  return { items, loading, error, reload: load, cancel };
}
