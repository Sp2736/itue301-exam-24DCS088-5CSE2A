/**
 * AdminDashboardPage — Overview metrics, plain-CSS 7-day bookings chart, and today's appointments
 * Owner: A08 | Used by: AdminPanel
 */
import { useEffect, useState } from 'react';
import { Badge, Card, ErrorState, Skeleton } from '../../components/ui';
import StatCard from '../../components/admin/StatCard';
import { apiFetch } from '../../lib/api';
import { STATUS_COLORS } from '../../constants/statusColors';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true); setError('');
    apiFetch('/api/v1/admin/stats')
      .then((res) => setStats(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  if (loading) return <Skeleton lines={5} />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const maxDay = Math.max(1, ...(stats.bookingsLast7Days || []).map((d) => d.count));

  return (
    <section className="stack">
      <h1>Admin dashboard</h1>
      <div className="grid">
        <StatCard label="Patients" value={stats.patients} />
        <StatCard label="Doctors" value={stats.doctors} hint={`${stats.linkedDoctors} linked`} />
        <StatCard label="Today's bookings" value={stats.todayCount} />
        <StatCard label="Revenue (paid)" value={`₹${stats.revenuePaid}`} hint={`Refunded ₹${stats.revenueRefunded} · Pending ${stats.pendingPayments}`} />
      </div>

      <Card>
        <h2>Bookings (last 7 days)</h2>
        <div className="bar-chart" role="img" aria-label="7-day bookings bar chart">
          {(stats.bookingsLast7Days || []).map((d) => (
            <div key={d.date} className="bar-col">
              <span className="bar-lbl">{d.count}</span>
              <div className="bar-fill" style={{ height: `${Math.round((d.count / maxDay) * 100)}%` }} />
              <span className="bar-lbl">{d.date.slice(5)}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card className="stack">
        <h2>Today&apos;s appointments</h2>
        {!stats.todayAppointments?.length ? <p className="appt__meta">No appointments today.</p> : (
          <div className="stack">
            {stats.todayAppointments.map((a) => (
              <div key={a._id} className="row" style={{ justifyContent: 'space-between' }}>
                <span><strong>{a.timeSlot}</strong> · {a.patientId?.name || 'Patient'} → {a.doctorId?.name || 'Removed doctor'} ({a.appointmentNo})</span>
                <Badge color={STATUS_COLORS[a.status]}>{a.status}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </section>
  );
}
