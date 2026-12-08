/**
 * Input — Labelled inset input or select field with hint and accessible icon error display
 * Owner: M01 | Used by: LoginPage, BookAppointmentPage, MyAppointmentsPage, DoctorPanel
 */
import { useId } from 'react';
import Icon from './Icon';

// Labelled field. Pass `as="select"` with <option> children for dropdowns.
export default function Input({ label, error = '', hint = '', as: Tag = 'input', children = null, ...rest }) {
  const id = useId();
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className={`field ${error ? 'field--error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <Tag id={id} aria-invalid={!!error} aria-describedby={describedBy} {...rest}>{children}</Tag>
      {hint && !error && <span id={`${id}-hint`} className="field__hint">{hint}</span>}
      {error && (
        <span id={`${id}-err`} className="field__error" role="alert">
          <Icon name="alert" size={16} />
          <span>{error}</span>
        </span>
      )}
    </div>
  );
}
