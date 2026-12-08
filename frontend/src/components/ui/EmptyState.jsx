/**
 * EmptyState — Empty list or fallback message card with optional action
 * Owner: M01 | Used by: MyAppointmentsPage, NotFound
 */
export default function EmptyState({ title, message = '', action = null }) {
  return (
    <div className="state card">
      <h2>{title}</h2>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}
