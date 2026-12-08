/**
 * PaymentBadge — Displays payment status (paid, pending, refunded, failed) beside AppointmentCard
 * Owner: A07 | Used by: MyAppointmentsPage
 */
import { Badge } from './ui';

const PAY_COLORS = {
  paid: 'var(--status-completed)',
  pending: 'var(--status-in-consultation)',
  refunded: 'var(--status-cancelled)',
  failed: 'var(--color-danger)',
};

export default function PaymentBadge({ status }) {
  if (!status) return null;
  return <Badge color={PAY_COLORS[status]}>{`Payment: ${status}`}</Badge>;
}
