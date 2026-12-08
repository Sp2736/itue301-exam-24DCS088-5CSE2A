/**
 * useMyAppointments — Loads patient appointments and handles local cancel/reschedule updates
 * Owner: M04, A05 | Used by: MyAppointmentsPage
 */
import { useCallback, useEffect, useState } from 'react';
import { cancelAppointment, getMyAppointments } from '../../lib/api/appointments';

// Fetches once; cancel and reschedule update local state without a re-fetch.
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

  const patchItem = useCallback((updated) => {
    setItems((list) => list.map((a) => (a._id === updated._id ? { ...a, ...updated } : a)));
  }, []);

  return { items, loading, error, reload: load, cancel, patchItem };
}
