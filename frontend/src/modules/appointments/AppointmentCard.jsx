/**
 * AppointmentCard — Presentational appointment card with status badge and conditional actions
 * Owner: M04, A01, A05 | Used by: MyAppointmentsPage, constants/statusColors
 */
import { Badge, Button, Card, Icon } from '../../components/ui';
import { STATUS_COLORS, formatDate } from '../../lib/format';

export { STATUS_COLORS };

export default function AppointmentCard({ appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel, onReschedule }) {
  const isCancelled = status === 'cancelled';
  return (
    <Card as="article" quiet={isCancelled} interactive={!isCancelled}>
      <div className="appt__top">
        <h3>{doctorName}</h3>
        <Badge color={STATUS_COLORS[status]}>{status}</Badge>
      </div>
      <p className="appt__meta">
        <span className="icon-well"><Icon name="clock" size={14} /></span>
        <span>{formatDate(date)} at {timeSlot}</span>
        {visitType === 'video' && <Badge outline><Icon name="video" size={14} /> VIDEO</Badge>}
      </p>
      <p className="appt__meta">Ref: {appointmentNo}</p>
      <div className="appt__foot">
        <span className="fee">₹{fee}</span>
        {status === 'booked' && (
          <div className="row">
            {onReschedule && <Button variant="secondary" onClick={() => onReschedule(appointmentNo)}>Reschedule</Button>}
            <Button variant="danger" onClick={() => onCancel(appointmentNo)}>Cancel</Button>
          </div>
        )}
      </div>
    </Card>
  );
}
