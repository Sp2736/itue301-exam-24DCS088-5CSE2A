/**
 * StatCard — Admin dashboard metric card
 * Owner: A03, A08 | Used by: AdminDashboardPage
 */
import { Card } from '../ui';

export default function StatCard({ label, value, hint = '' }) {
  return (
    <Card as="article">
      <p className="appt__meta" style={{ marginTop: 0 }}>{label}</p>
      <p style={{ fontSize: 'var(--fs-xl)', fontWeight: 700, margin: 0 }}>{value}</p>
      {hint && <p className="field__hint" style={{ marginBottom: 0 }}>{hint}</p>}
    </Card>
  );
}
