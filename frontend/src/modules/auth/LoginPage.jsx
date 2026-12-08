/**
 * LoginPage — Combined login and patient registration screen
 * Owner: M01 | Used by: App.jsx
 */
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Button, Card, Input } from '../../components/ui';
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

  async function onSubmit(e) {
    e.preventDefault();
    const found = validate(values, isRegister);
    setErrors(found);
    if (Object.keys(found).length) return;
    const user = await submit(values, isRegister);
    if (user) navigate(homeForRole(user.role));
  }

  return (
    <Card as="section" className="auth-card">
      <h1>{isRegister ? 'Create your account' : 'Log in'}</h1>
      <form className="stack" onSubmit={onSubmit} noValidate>
        {isRegister && <Input label="Name" value={values.name} onChange={set('name')} error={errors.name} autoComplete="name" />}
        <Input label="Email" type="email" value={values.email} onChange={set('email')} error={errors.email} autoComplete="email" />
        {isRegister && <Input label="Phone" type="tel" inputMode="numeric" value={values.phone} onChange={set('phone')} error={errors.phone} hint="10 digits" autoComplete="tel" />}
        <Input label="Password" type="password" value={values.password} onChange={set('password')} error={errors.password} autoComplete={isRegister ? 'new-password' : 'current-password'} />
        {error && <p className="field__error" role="alert">{error}</p>}
        <Button type="submit" block disabled={loading}>{loading ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}</Button>
      </form>
      <p>
        {isRegister ? 'Already registered? ' : 'New patient? '}
        <Button variant="secondary" onClick={() => { setIsRegister((r) => !r); setErrors({}); }}>
          {isRegister ? 'Log in instead' : 'Create an account'}
        </Button>
      </p>
      {!isRegister && <p><Link to="/forgot-password">Forgot password?</Link></p>}
    </Card>
  );
}
