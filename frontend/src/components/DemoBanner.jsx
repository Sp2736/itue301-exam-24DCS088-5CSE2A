/**
 * DemoBanner — Disclosure banner indicating simulated SMS, email, and payment providers
 * Owner: A07 | Used by: PayDummyModal, ForgotPasswordPage, AdminNotificationsPage, AdminPaymentsPage
 */
import { Icon } from './ui';

export default function DemoBanner() {
  return (
    <p className="demo-banner">
      <Icon name="info" size={18} />
      <span>Demo mode: SMS, email and payments are simulated.</span>
    </p>
  );
}
