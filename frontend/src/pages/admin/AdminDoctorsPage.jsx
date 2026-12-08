/**
 * AdminDoctorsPage — Admin doctor CRUD, availability, delete confirm, and user linking
 * Owner: A04 | Used by: AdminPanel
 */
import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, ErrorState, Input, Skeleton, useToast } from '../../components/ui';
import ConfirmModal from '../../components/admin/ConfirmModal';
import DataTable from '../../components/admin/DataTable';
import FormModal from '../../components/admin/FormModal';
import SearchBar from '../../components/admin/SearchBar';
import { apiFetch } from '../../lib/api';

const EMPTY = { name: '', specialization: '', consultationFee: '500', isAvailable: true };

export default function AdminDoctorsPage() {
  const toast = useToast();
  const [doctors, setDoctors] = useState([]);
  const [doctorUsers, setDoctorUsers] = useState([]);
  const [q, setQ] = useState('');
  const [isAvailable, setIsAvailable] = useState('');
  const [linked, setLinked] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [linkTarget, setLinkTarget] = useState(null);
  const [linkUserId, setLinkUserId] = useState('');
  const [delTarget, setDelTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const qs = new URLSearchParams();
      if (q) qs.set('q', q);
      if (isAvailable) qs.set('isAvailable', isAvailable);
      if (linked) qs.set('linked', linked);
      const [dRes, uRes] = await Promise.all([
        apiFetch(`/api/v1/admin/doctors?${qs.toString()}`),
        apiFetch('/api/v1/admin/users?role=doctor&isActive=true&limit=50'),
      ]);
      setDoctors(dRes.data || []);
      setDoctorUsers(uRes.data || []);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, [q, isAvailable, linked]);

  useEffect(() => { load(); }, [load]);

  const openNew = () => { setEditing(null); setForm(EMPTY); setFormOpen(true); };
  const openEdit = (d) => {
    setEditing(d);
    setForm({ name: d.name, specialization: d.specialization, consultationFee: String(d.consultationFee), isAvailable: d.isAvailable });
    setFormOpen(true);
  };

  async function saveDoctor(e) {
    e.preventDefault();
    try {
      const body = { ...form, consultationFee: Number(form.consultationFee) };
      if (editing) await apiFetch(`/api/v1/admin/doctors/${editing._id}`, { method: 'PUT', body });
      else await apiFetch('/api/v1/admin/doctors', { method: 'POST', body });
      toast(editing ? 'Doctor updated.' : 'Doctor created.', 'success');
      setFormOpen(false);
      load();
    } catch (err) { toast(err.message, 'error'); }
  }

  async function doDelete() {
    try {
      await apiFetch(`/api/v1/admin/doctors/${delTarget._id}`, { method: 'DELETE' });
      toast('Doctor deleted.', 'success');
      setDelTarget(null);
      load();
    } catch (err) { toast(err.message, 'error'); }
  }

  async function doLink(e) {
    e.preventDefault();
    try {
      await apiFetch(`/api/v1/admin/doctors/${linkTarget._id}/link-user`, { method: 'PATCH', body: { userId: linkUserId } });
      toast('Doctor linked.', 'success');
      setLinkTarget(null);
      load();
    } catch (err) { toast(err.message, 'error'); }
  }

  async function doUnlink(d) {
    try {
      await apiFetch(`/api/v1/admin/doctors/${d._id}/link-user`, { method: 'DELETE' });
      toast('Doctor unlinked.', 'success');
      load();
    } catch (err) { toast(err.message, 'error'); }
  }

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'specialization', label: 'Specialization' },
    { key: 'consultationFee', label: 'Fee', render: (d) => `₹${d.consultationFee}` },
    { key: 'isAvailable', label: 'Availability', render: (d) => <Badge color={d.isAvailable ? 'var(--status-completed)' : 'var(--status-cancelled)'}>{d.isAvailable ? 'Available' : 'Unavailable'}</Badge> },
    { key: 'userId', label: 'Linked account', render: (d) => (d.userId ? `${d.userId.name} (${d.userId.email})` : 'Unlinked') },
    {
      key: 'actions', label: 'Actions',
      render: (d) => (
        <div className="row">
          <Button variant="secondary" onClick={() => openEdit(d)}>Edit</Button>
          {d.userId
            ? <Button variant="secondary" onClick={() => doUnlink(d)}>Unlink</Button>
            : <Button variant="secondary" onClick={() => { setLinkTarget(d); setLinkUserId(''); }}>Link</Button>}
          <Button variant="danger" onClick={() => setDelTarget(d)}>Delete</Button>
        </div>
      ),
    },
  ];

  return (
    <section className="stack">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1>Doctors</h1>
        <Button onClick={openNew}>New doctor</Button>
      </div>
      <Card className="stack">
        <div className="grid">
          <SearchBar label="Search" placeholder="Name or specialization" value={q} onChange={setQ} />
          <Input as="select" label="Availability" value={isAvailable} onChange={(e) => setIsAvailable(e.target.value)}>
            <option value="">All</option><option value="true">Available</option><option value="false">Unavailable</option>
          </Input>
          <Input as="select" label="Linked" value={linked} onChange={(e) => setLinked(e.target.value)}>
            <option value="">All</option><option value="true">Linked</option><option value="false">Unlinked</option>
          </Input>
        </div>
        {loading && <Skeleton lines={4} />}
        {!loading && error && <ErrorState message={error} onRetry={load} />}
        {!loading && !error && <DataTable columns={columns} rows={doctors} />}
      </Card>
      <FormModal open={formOpen} title={editing ? 'Edit doctor' : 'New doctor'} onClose={() => setFormOpen(false)}>
        <form className="stack" onSubmit={saveDoctor}>
          <Input label="Name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
          <Input label="Specialization" value={form.specialization} onChange={(e) => setForm((f) => ({ ...f, specialization: e.target.value }))} required />
          <Input label="Consultation fee" type="number" min="100" max="5000" value={form.consultationFee} onChange={(e) => setForm((f) => ({ ...f, consultationFee: e.target.value }))} required />
          <Input as="select" label="Available" value={String(form.isAvailable)} onChange={(e) => setForm((f) => ({ ...f, isAvailable: e.target.value === 'true' }))}>
            <option value="true">Available</option><option value="false">Unavailable</option>
          </Input>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Save' : 'Create'}</Button>
          </div>
        </form>
      </FormModal>
      <FormModal open={!!linkTarget} title={`Link user to ${linkTarget?.name || ''}`} onClose={() => setLinkTarget(null)}>
        <form className="stack" onSubmit={doLink}>
          <Input as="select" label="Doctor account" value={linkUserId} onChange={(e) => setLinkUserId(e.target.value)} required>
            <option value="">Select active doctor user</option>
            {doctorUsers.map((u) => <option key={u._id} value={u._id}>{u.name} ({u.email})</option>)}
          </Input>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setLinkTarget(null)}>Cancel</Button>
            <Button type="submit" disabled={!linkUserId}>Link</Button>
          </div>
        </form>
      </FormModal>
      <ConfirmModal open={!!delTarget} title="Delete doctor" message={`Delete ${delTarget?.name}?`} confirmLabel="Delete" danger onConfirm={doDelete} onClose={() => setDelTarget(null)} />
    </section>
  );
}
