/**
 * ErrorState — Alert banner with optional retry button
 * Owner: M01 | Used by: Pages, ErrorBoundary
 */
import Button from './Button';

export default function ErrorState({ message, onRetry }) {
  return (
    <div className="state state--error" role="alert">
      <p>{message}</p>
      {onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
    </div>
  );
}
