/**
 * ErrorBoundary — Top-level React render error boundary with reload fallback
 * Owner: M01 | Used by: App.jsx
 */
import { Component } from 'react';
import { ErrorState } from '../ui';

// Catches render errors so the app shows an error page instead of a blank screen.
/** @extends {Component<{children?: any}, {failed: boolean}>} */
export default class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <div className="container"><ErrorState message="Something went wrong. Reload the page." onRetry={() => window.location.reload()} /></div>;
    return /** @type {any} */ (this).props.children;
  }
}
