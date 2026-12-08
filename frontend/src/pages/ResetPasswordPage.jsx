/**
 * ResetPasswordPage — Password reset confirmation form using single-use token
 * Owner: A02 | Used by: App.jsx
 */
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button, Card, Input } from '../components/ui';
import { resetPassword } from '../lib/api/auth';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState('');
  const [error, setError] = useState('');

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await resetPassword(token, password);
      setDone(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card as="section" size="lg" className="auth-card">
      <h1>Reset password</h1>
      <form className="stack" onSubmit={onSubmit}>
        <Input label="New password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} hint="At least 8 characters" required />
        {error && <p className="field__error" role="alert">{error}</p>}
        {done && <p role="status">{done} <Link to="/">Log in</Link></p>}
        <Button type="submit" block disabled={loading || password.length < 8}>
          {loading ? 'Updating…' : 'Update password'}
        </Button>
      </form>
    </Card>
  );
}
