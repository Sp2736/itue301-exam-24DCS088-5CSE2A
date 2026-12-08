/**
 * AppointmentCard — Presentational appointment card with status badge and conditional cancel
 * Owner: M04, A01 | Used by: MyAppointmentsPage, constants/statusColors
 */
import { Badge, Button, Card } from '../../components/ui';
import { STATUS_COLORS, formatDate } from '../../lib/format';

export { STATUS_COLORS };

export default function AppointmentCard({ appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel }) {
  return (
    <Card as="article">
      <div className="appt__top">
        <h3>{doctorName}</h3>
        <Badge color={STATUS_COLORS[status]}>{status}</Badge>
      </div>
      <p className="appt__meta">
        {formatDate(date)} at {timeSlot} {visitType === 'video' && <Badge outline>VIDEO</Badge>}
      </p>
      <p className="appt__meta">Ref: {appointmentNo}</p>
      <div className="appt__foot">
        <span className="fee">₹{fee}</span>
        {status === 'booked' && <Button variant="danger" onClick={() => onCancel(appointmentNo)}>Cancel</Button>}
      </div>
    </Card>
  );
}
