/**
 * useDoctors — Fetches doctor directory and supports local availability updates
 * Owner: M02, M03, M05 | Used by: BookAppointmentPage, DoctorPanel
 */
import { useCallback, useEffect, useState } from 'react';
import { listDoctors } from '../../lib/api/doctors';

export function useDoctors() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setDoctors((await listDoctors()).data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const patchLocal = useCallback((updated) => {
    setDoctors((prev) => prev.map((d) => (d._id === updated._id ? { ...d, ...updated } : d)));
  }, []);

  return { doctors, loading, error, reload: load, patchLocal };
}
