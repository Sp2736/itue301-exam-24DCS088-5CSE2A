/**
 * AdminSystemPage — Live cache adapter stats, jobQueue counters, and instance info
 * Owner: A08 | Used by: AdminPanel
 */
import { useEffect, useState } from 'react';
import { Button, Card, ErrorState, Skeleton, useToast } from '../../components/ui';
import StatCard from '../../components/admin/StatCard';
import { apiFetch } from '../../lib/api';

export default function AdminSystemPage() {
  const toast = useToast();
  const [sys, setSys] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true); setError('');
    apiFetch('/api/v1/admin/system')
      .then((res) => setSys(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  async function clearCache() {
    try {
      await apiFetch('/api/v1/admin/system/cache/clear', { method: 'POST' });
      toast('Cache cleared.', 'success');
      load();
    } catch (err) { toast(err.message, 'error'); }
  }

  if (loading) return <Skeleton lines={4} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <section className="stack">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1>System monitor</h1>
        <div className="row">
          <Button variant="secondary" onClick={load}>Refresh</Button>
          <Button onClick={clearCache}>Clear cache</Button>
        </div>
      </div>
      <div className="grid">
        <StatCard label="Instance" value={sys.instanceId} hint={`Uptime ${sys.uptimeSec}s · Demo ${sys.env?.demoMode ? 'ON' : 'OFF'}`} />
        <StatCard label={`Cache (${sys.cache?.driver})`} value={`${sys.cache?.hits} hits / ${sys.cache?.misses} misses`} hint={`${sys.cache?.keys} keys`} />
        <StatCard label="Job queue" value={`${sys.queue?.completed} done`} hint={`waiting ${sys.queue?.waiting} · active ${sys.queue?.active} · failed ${sys.queue?.failed}`} />
      </div>
      {sys.queue?.deadLetter?.length > 0 && (
        <Card className="stack">
          <h2>Dead-letter jobs</h2>
          {sys.queue.deadLetter.map((j, idx) => (
            <p key={idx} className="appt__meta">{j.name} · attempts={j.attempts} · {j.error}</p>
          ))}
        </Card>
      )}
    </section>
  );
}
