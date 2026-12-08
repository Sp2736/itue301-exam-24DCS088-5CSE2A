/**
 * ForgotPasswordPage — Dummy forgot-password request form with demo reset link display
 * Owner: A02 | Used by: App.jsx
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, Input } from '../components/ui';
import { forgotPassword } from '../lib/api/auth';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [resetLink, setResetLink] = useState('');
  const [error, setError] = useState('');

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true); setError(''); setMsg(''); setResetLink('');
    try {
      const res = await forgotPassword(email);
      setMsg(res.message);
      if (res.resetLink) setResetLink(res.resetLink);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card as="section" className="auth-card">
      <h1>Forgot password</h1>
      <p className="demo-banner">Demo mode: SMS, email and payments are simulated.</p>
      <form className="stack" onSubmit={onSubmit} style={{ marginTop: 'var(--space-4)' }}>
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        {error && <p className="field__error" role="alert">{error}</p>}
        {msg && <p role="status">{msg}</p>}
        {resetLink && (
          <p role="status">
            Demo reset link: <Link to={new URL(resetLink).pathname}>{resetLink}</Link>
          </p>
        )}
        <Button type="submit" block disabled={loading || !email.trim()}>
          {loading ? 'Sending…' : 'Send reset link'}
        </Button>
      </form>
      <p><Link to="/">Back to login</Link></p>
    </Card>
  );
}
