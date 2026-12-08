/**
 * AdminUsersPage — Searchable, paginated user directory with create, edit, status, and reset actions
 * Owner: A03 | Used by: AdminPanel
 */
import { useState } from 'react';
import { Badge, Button, Card, ErrorState, Input, Skeleton, useToast } from '../../components/ui';
import DataTable from '../../components/admin/DataTable';
import FormModal from '../../components/admin/FormModal';
import Pagination from '../../components/admin/Pagination';
import SearchBar from '../../components/admin/SearchBar';
import { usePaginatedFetch } from '../../hooks/usePaginatedFetch';
import { apiFetch } from '../../lib/api';

const EMPTY = { name: '', email: '', phone: '', password: '', role: 'patient' };

export default function AdminUsersPage() {
  const toast = useToast();
  const [params, setParams] = useState({ page: 1, limit: 10, q: '', role: '', isActive: '' });
  const { data, meta, loading, error, reload } = usePaginatedFetch('/api/v1/admin/users', params);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);

  const openNew = () => { setEditing(null); setForm(EMPTY); setModalOpen(true); };
  const openEdit = (u) => { setEditing(u); setForm({ name: u.name, email: u.email, phone: u.phone || '', password: '', role: u.role }); setModalOpen(true); };

  async function onSubmit(e) {
    e.preventDefault();
    try {
      if (editing) {
        await apiFetch(`/api/v1/admin/users/${editing._id}`, { method: 'PATCH', body: { name: form.name, phone: form.phone || undefined, role: form.role } });
        toast('User updated.', 'success');
      } else {
        await apiFetch('/api/v1/admin/users', { method: 'POST', body: form });
        toast('User created.', 'success');
      }
      setModalOpen(false);
      reload();
    } catch (err) { toast(err.message, 'error'); }
  }

  async function toggleStatus(u) {
    try {
      await apiFetch(`/api/v1/admin/users/${u._id}/status`, { method: 'PATCH', body: { isActive: u.isActive === false } });
      toast(`User ${u.isActive === false ? 'activated' : 'deactivated'}.`, 'success');
      reload();
    } catch (err) { toast(err.message, 'error'); }
  }

  async function sendReset(u) {
    try {
      const res = await apiFetch(`/api/v1/admin/users/${u._id}/send-reset`, { method: 'POST' });
      toast(res.resetLink ? `Reset link ready: ${res.resetLink}` : res.message, 'success');
    } catch (err) { toast(err.message, 'error'); }
  }

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'role', label: 'Role', render: (u) => <Badge>{u.role}</Badge> },
    { key: 'isActive', label: 'Status', render: (u) => <Badge color={u.isActive === false ? 'var(--status-cancelled)' : 'var(--status-completed)'}>{u.isActive === false ? 'Inactive' : 'Active'}</Badge> },
    {
      key: 'actions', label: 'Actions',
      render: (u) => (
        <div className="row">
          <Button variant="secondary" onClick={() => openEdit(u)}>Edit</Button>
          <Button variant="secondary" onClick={() => toggleStatus(u)}>{u.isActive === false ? 'Activate' : 'Deactivate'}</Button>
          <Button variant="secondary" onClick={() => sendReset(u)}>Reset</Button>
        </div>
      ),
    },
  ];

  return (
    <section className="stack">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1>Users</h1>
        <Button onClick={openNew}>New user</Button>
      </div>
      <Card className="stack">
        <div className="grid">
          <SearchBar label="Search" placeholder="Name, email, phone" value={params.q} onChange={(q) => setParams((p) => ({ ...p, q, page: 1 }))} />
          <Input as="select" label="Role" value={params.role} onChange={(e) => setParams((p) => ({ ...p, role: e.target.value, page: 1 }))}>
            <option value="">All roles</option>
            <option value="patient">patient</option>
            <option value="doctor">doctor</option>
            <option value="admin">admin</option>
          </Input>
          <Input as="select" label="Active" value={params.isActive} onChange={(e) => setParams((p) => ({ ...p, isActive: e.target.value, page: 1 }))}>
            <option value="">All</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </Input>
        </div>
        {loading && <Skeleton lines={4} />}
        {!loading && error && <ErrorState message={error} onRetry={reload} />}
        {!loading && !error && <DataTable columns={columns} rows={data} />}
        <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} onPage={(page) => setParams((p) => ({ ...p, page }))} />
      </Card>
      <FormModal open={modalOpen} title={editing ? 'Edit user' : 'New user'} onClose={() => setModalOpen(false)}>
        <form className="stack" onSubmit={onSubmit}>
          <Input label="Name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
          {!editing && <Input label="Email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required />}
          <Input label="Phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} hint="10 digits" />
          {!editing && <Input label="Password" type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} required />}
          <Input as="select" label="Role" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
            <option value="patient">patient</option>
            <option value="doctor">doctor</option>
            <option value="admin">admin</option>
          </Input>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Save' : 'Create'}</Button>
          </div>
        </form>
      </FormModal>
    </section>
  );
}
