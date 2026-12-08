/**
 * LoginPage — Combined login and patient registration screen
 * Owner: M01 | Used by: App.jsx
 */
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { BrandMark, Button, Card, Icon, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useAuthForm, validate } from './useAuthForm';

const EMPTY = { name: '', email: '', phone: '', password: '' };

export default function LoginPage() {
  const { token, role } = useAuth();
  const navigate = useNavigate();
  const { submit, loading, error } = useAuthForm();
  const [isRegister, setIsRegister] = useState(false);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});

  const homeForRole = (r) => (r === 'admin' ? '/admin' : r === 'doctor' ? '/doctor' : '/book');
  if (token) return <Navigate to={homeForRole(role)} replace />;

  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }));
  const switchMode = (next) => { setIsRegister(next); setErrors({}); };

  async function onSubmit(e) {
    e.preventDefault();
    const found = validate(values, isRegister);
    setErrors(found);
    if (Object.keys(found).length) return;
    const user = await submit(values, isRegister);
    if (user) navigate(homeForRole(user.role));
  }

  return (
    <Card as="section" size="lg" className="auth-card">
      <div className="auth-brand">
        <BrandMark size={48} />
        <span className="auth-brand__name">MediSlot</span>
        <p className="auth-brand__tag">Calm, connected clinic scheduling.</p>
      </div>
      <div className="segmented" role="group" aria-label="Account mode" style={{ marginBottom: 'var(--space-5)' }}>
        <button type="button" className={`segmented__btn ${!isRegister ? 'segmented__btn--active' : ''}`} aria-pressed={!isRegister} onClick={() => switchMode(false)}>
          Log in
        </button>
        <button type="button" className={`segmented__btn ${isRegister ? 'segmented__btn--active' : ''}`} aria-pressed={isRegister} onClick={() => switchMode(true)}>
          Create account
        </button>
      </div>
      <h1>{isRegister ? 'Create your account' : 'Log in'}</h1>
      <form className="stack" onSubmit={onSubmit} noValidate>
        {isRegister && <Input label="Name" value={values.name} onChange={set('name')} error={errors.name} autoComplete="name" />}
        <Input label="Email" type="email" value={values.email} onChange={set('email')} error={errors.email} autoComplete="email" />
        {isRegister && <Input label="Phone" type="tel" inputMode="numeric" value={values.phone} onChange={set('phone')} error={errors.phone} hint="10 digits" autoComplete="tel" />}
        <Input label="Password" type="password" value={values.password} onChange={set('password')} error={errors.password} autoComplete={isRegister ? 'new-password' : 'current-password'} />
        {error && (
          <p className="status-panel status-panel--error" role="alert">
            <span><Icon name="alert" size={16} /> {error}</span>
          </p>
        )}
        <Button type="submit" block disabled={loading}>{loading ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}</Button>
      </form>
      {!isRegister && (
        <div className="auth-links">
          <Link to="/forgot-password">Forgot password?</Link>
        </div>
      )}
    </Card>
  );
}
