/**
 * ErrorState — Raised card framing a danger-tinted inset alert panel with retry action
 * Owner: M01 | Used by: Pages, ErrorBoundary
 */
import Button from './Button';
import Icon from './Icon';

export default function ErrorState({ message, onRetry }) {
  return (
    <div className="card state">
      <div className="state--error stack" role="alert">
        <div className="row" style={{ justifyContent: 'center' }}>
          <Icon name="alert" size={20} />
          <strong>Unable to complete request</strong>
        </div>
        <p style={{ marginInline: 'auto', marginBlock: 0 }}>{message}</p>
      </div>
      {onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
    </div>
  );
}
