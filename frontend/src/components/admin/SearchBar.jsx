/**
 * SearchBar — 400ms debounced search input for admin tables
 * Owner: A03 | Used by: AdminUsersPage, AdminDoctorsPage, AdminAppointmentsPage
 */
import { useEffect, useState } from 'react';
import { Input } from '../ui';

export default function SearchBar({ label = 'Search', placeholder = 'Search…', value = '', onChange }) {
  const [text, setText] = useState(value);
  useEffect(() => { setText(value); }, [value]);
  useEffect(() => {
    const t = setTimeout(() => { if (text !== value) onChange(text); }, 400);
    return () => clearTimeout(t);
  }, [text, value, onChange]);

  return <Input label={label} placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} />;
}
