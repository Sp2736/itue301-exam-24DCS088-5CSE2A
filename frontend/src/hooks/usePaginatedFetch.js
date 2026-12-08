/**
 * usePaginatedFetch — Debounced paginated fetch hook for admin tables and lists
 * Owner: A03 | Used by: AdminUsersPage, AdminAppointmentsPage, AdminPaymentsPage, NotificationsPage
 */
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

export function usePaginatedFetch(basePath, params = {}) {
  const [data, setData] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const key = JSON.stringify(params);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = new URLSearchParams();
      for (const [k, v] of Object.entries(JSON.parse(key))) {
        if (v !== '' && v !== undefined && v !== null) qs.set(k, String(v));
      }
      const res = await apiFetch(`${basePath}?${qs.toString()}`);
      setData(res.data || []);
      setMeta({ page: res.page || 1, limit: res.limit || 10, total: res.total || 0, totalPages: res.totalPages || 1 });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [basePath, key]);

  useEffect(() => { load(); }, [load]);
  return { data, meta, loading, error, reload: load };
}
