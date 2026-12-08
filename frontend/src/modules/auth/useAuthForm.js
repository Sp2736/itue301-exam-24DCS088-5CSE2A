/**
 * useAuthForm — Client validation and submit handler for login and register
 * Owner: M01 | Used by: LoginPage
 */
import { useState } from 'react';
import * as authApi from '../../lib/api/auth';
import { useAuth } from '../../context/AuthContext';

const EMAIL_RE = /^\S+@\S+\.\S+$/;
const PHONE_RE = /^\d{10}$/;

export function validate(values, isRegister) {
  const e = {};
  if (isRegister && !values.name.trim()) e.name = 'Enter your name.';
  if (!EMAIL_RE.test(values.email)) e.email = 'Enter a valid email address.';
  if (isRegister && !PHONE_RE.test(values.phone)) e.phone = 'Phone must be 10 digits.';
  if (values.password.length < 6) e.password = 'Password must be at least 6 characters.';
  return e;
}

// Handles login + register-then-login. Returns the user on success.
export function useAuthForm() {
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(values, isRegister) {
    setLoading(true); setError('');
    try {
      if (isRegister) await authApi.register(values);
      const res = await authApi.login({ email: values.email, password: values.password });
      login(res.token, res.user, res.refreshToken);
      return res.user;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  }
  return { submit, loading, error };
}
