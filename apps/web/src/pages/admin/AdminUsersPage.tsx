import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Search, Plus, Pencil, Trash2, X } from 'lucide-react';

interface UserRow {
  id: string;
  email: string;
  fullName: string;
  role: string;
  status: string;
  emailVerified: boolean;
  dateOfBirth?: string;
  countryCode?: string;
  createdAt: string;
}

export default function AdminUsersPage() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState<UserRow | null>(null);
  const [deleteUser, setDeleteUser] = useState<UserRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const qc = useQueryClient();

  const usersQ = useQuery({
    queryKey: ['admin-users', q, page],
    queryFn: () => api.admin.users.list({ search: q, page, pageSize: 25 }) as Promise<{ items: UserRow[]; total: number }>,
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ['admin-users'] });

  const act = async (id: string, action: string) => {
    const reason = window.prompt(`Reason for ${action}? (required for audit)`) ?? undefined;
    setBusy(true); setError(null);
    try {
      await api.admin.users.action(id, { action, reason });
      await refresh();
    } catch (e: any) {
      setError(e.message ?? `Failed to ${action}`);
    } finally { setBusy(false); }
  };

  const doDelete = async (u: UserRow) => {
    setBusy(true); setError(null);
    try {
      await api.admin.users.remove(u.id);
      setDeleteUser(null);
      await refresh();
    } catch (e: any) {
      setError(e.message ?? 'Delete failed');
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Users</h1>
        <button
          onClick={() => { setError(null); setCreateOpen(true); }}
          className="flex items-center gap-2 px-4 py-2 rounded-button bg-primary text-sm font-medium"
        >
          <Plus size={16} /> Create user
        </button>
      </div>

      {error && (
        <div className="text-sm text-danger bg-danger/10 border border-danger/30 rounded p-3">
          {error}
        </div>
      )}

      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
          placeholder="Search by email or name"
          className="w-full pl-9 pr-4 py-2 rounded-button bg-card border border-border outline-none focus:border-secondary"
        />
      </div>

      <div className="bg-card border border-border rounded-card overflow-x-auto">
        <table className="w-full text-sm min-w-[900px]">
          <thead className="text-muted border-b border-border">
            <tr>
              <th className="text-left p-3">Name</th>
              <th className="text-left p-3">Email</th>
              <th className="text-left p-3">Role</th>
              <th className="text-left p-3">Status</th>
              <th className="text-left p-3">Verified</th>
              <th className="text-left p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {usersQ.data?.items?.map((u) => (
              <tr key={u.id} className="border-b border-border/60 last:border-0">
                <td className="p-3">{u.fullName}</td>
                <td className="p-3">{u.email}</td>
                <td className="p-3">
                  <span className="px-2 py-0.5 rounded bg-primary/20 text-secondary text-xs">{u.role}</span>
                </td>
                <td className="p-3">
                  <span className={`px-2 py-0.5 rounded text-xs ${
                    u.status === 'active' ? 'bg-success/20 text-success'
                    : u.status === 'suspended' ? 'bg-accent/20 text-accent'
                    : 'bg-danger/20 text-danger'
                  }`}>{u.status}</span>
                </td>
                <td className="p-3 text-xs text-muted">{u.emailVerified ? 'Yes' : 'No'}</td>
                <td className="p-3">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => { setError(null); setEditUser(u); }}
                      className="flex items-center gap-1 px-2 py-1 rounded bg-secondary/20 text-secondary text-xs hover:bg-secondary/30"
                    >
                      <Pencil size={12} /> Edit
                    </button>
                    {u.status !== 'suspended' && (
                      <button onClick={() => act(u.id, 'suspend')} disabled={busy}
                        className="px-2 py-1 rounded bg-accent/20 text-accent text-xs disabled:opacity-50">
                        Suspend
                      </button>
                    )}
                    {u.status !== 'banned' && (
                      <button onClick={() => act(u.id, 'ban')} disabled={busy}
                        className="px-2 py-1 rounded bg-danger/20 text-danger text-xs disabled:opacity-50">
                        Ban
                      </button>
                    )}
                    {u.status !== 'active' && (
                      <button onClick={() => act(u.id, 'restore')} disabled={busy}
                        className="px-2 py-1 rounded bg-success/20 text-success text-xs disabled:opacity-50">
                        Restore
                      </button>
                    )}
                    <button
                      onClick={() => { setError(null); setDeleteUser(u); }}
                      className="flex items-center gap-1 px-2 py-1 rounded bg-danger/10 text-danger text-xs hover:bg-danger/20"
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {usersQ.isLoading && <tr><td colSpan={6} className="p-6 text-center text-muted">Loading…</td></tr>}
            {!usersQ.isLoading && !usersQ.data?.items?.length && (
              <tr><td colSpan={6} className="p-6 text-center text-muted">No users found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex gap-2">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}
          className="px-3 py-1 rounded bg-card border border-border text-sm disabled:opacity-40">Previous</button>
        <button onClick={() => setPage(page + 1)}
          className="px-3 py-1 rounded bg-card border border-border text-sm">Next</button>
      </div>

      {createOpen && (
        <CreateUserModal
          onClose={() => setCreateOpen(false)}
          onCreated={() => { setCreateOpen(false); refresh(); }}
        />
      )}
      {editUser && (
        <EditUserModal
          user={editUser}
          onClose={() => setEditUser(null)}
          onSaved={() => { setEditUser(null); refresh(); }}
        />
      )}
      {deleteUser && (
        <ConfirmDeleteModal
          user={deleteUser}
          busy={busy}
          onCancel={() => setDeleteUser(null)}
          onConfirm={() => doDelete(deleteUser)}
        />
      )}
    </div>
  );
}

/* ─────────────── CREATE MODAL ─────────────── */

function CreateUserModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({
    email: '',
    password: '',
    fullName: '',
    dateOfBirth: '',
    countryCode: 'KE',
    gender: 'prefer_not_to_say',
    role: 'user',
    status: 'active',
    emailVerified: true,
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null); setBusy(true);
    try {
      await api.admin.users.create(form);
      onCreated();
    } catch (err: any) {
      const fe = err.details?.fieldErrors;
      if (fe) {
        const first = Object.entries(fe)[0];
        const msg = Array.isArray(first[1]) ? (first[1] as string[])[0] : String(first[1]);
        setError(`${first[0]}: ${msg}`);
      } else {
        setError(err.message ?? 'Create failed');
      }
    } finally { setBusy(false); }
  };

  return (
    <Modal title="Create user" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        {error && <div className="text-sm text-danger bg-danger/10 border border-danger/30 rounded p-2">{error}</div>}
        <Field label="Full name">
          <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="w-full px-3 py-2 rounded-button bg-surface border border-border outline-none focus:border-secondary" />
        </Field>
        <Field label="Email">
          <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-3 py-2 rounded-button bg-surface border border-border outline-none focus:border-secondary" />
        </Field>
        <Field label="Password (10+ chars, upper, lower, digit, symbol)">
          <input required type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full px-3 py-2 rounded-button bg-surface border border-border outline-none focus:border-secondary" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date of birth">
            <input required type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              className="w-full px-3 py-2 rounded-button bg-surface border border-border outline-none focus:border-secondary" />
          </Field>
          <Field label="Country">
            <select value={form.countryCode} onChange={(e) => setForm({ ...form, countryCode: e.target.value })}
              className="w-full px-3 py-2 rounded-button bg-surface border border-border outline-none focus:border-secondary">
              <option value="KE">KE</option><option value="US">US</option><option value="GB">GB</option>
              <option value="DE">DE</option><option value="FR">FR</option><option value="CA">CA</option>
            </select>
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Role">
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full px-3 py-2 rounded-button bg-surface border border-border outline-none focus:border-secondary">
              <option value="user">user</option>
              <option value="moderator">moderator</option>
              <option value="admin">admin</option>
              <option value="super_admin">super_admin</option>
            </select>
          </Field>
          <Field label="Status">
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full px-3 py-2 rounded-button bg-surface border border-border outline-none focus:border-secondary">
              <option value="active">active</option>
              <option value="pending_verification">pending_verification</option>
              <option value="suspended">suspended</option>
              <option value="banned">banned</option>
            </select>
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.emailVerified}
            onChange={(e) => setForm({ ...form, emailVerified: e.target.checked })} />
          Email verified
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-button border border-border text-sm">Cancel</button>
          <button disabled={busy} className="px-4 py-2 rounded-button bg-primary text-sm disabled:opacity-60">
            {busy ? 'Creating…' : 'Create user'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ─────────────── EDIT MODAL ─────────────── */

function EditUserModal({
  user, onClose, onSaved,
}: { user: UserRow; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    status: user.status,
    emailVerified: user.emailVerified,
    dateOfBirth: user.dateOfBirth ?? '',
    countryCode: user.countryCode ?? 'KE',
    newPassword: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null); setBusy(true);

    // Only send changed fields to keep audit clean
    const payload: Record<string, unknown> = {};
    if (form.fullName !== user.fullName) payload.fullName = form.fullName;
    if (form.email !== user.email) payload.email = form.email;
    if (form.role !== user.role) payload.role = form.role;
    if (form.status !== user.status) payload.status = form.status;
    if (form.emailVerified !== user.emailVerified) payload.emailVerified = form.emailVerified;
    if (form.dateOfBirth && form.dateOfBirth !== user.dateOfBirth) payload.dateOfBirth = form.dateOfBirth;
    if (form.countryCode && form.countryCode !== user.countryCode) payload.countryCode = form.countryCode;
    if (form.newPassword) payload.newPassword = form.newPassword;

    if (Object.keys(payload).length === 0) {
      setError('No changes to save');
      setBusy(false);
      return;
    }

    try {
      await api.admin.users.update(user.id, payload);
      onSaved();
    } catch (err: any) {
      const fe = err.details?.fieldErrors;
      if (fe) {
        const first = Object.entries(fe)[0];
        const msg = Array.isArray(first[1]) ? (first[1] as string[])[0] : String(first[1]);
        setError(`${first[0]}: ${msg}`);
      } else {
        setError(err.message ?? 'Update failed');
      }
    } finally { setBusy(false); }
  };

  return (
    <Modal title={`Edit ${user.fullName}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        {error && <div className="text-sm text-danger bg-danger/10 border border-danger/30 rounded p-2">{error}</div>}
        <Field label="Full name">
          <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="w-full px-3 py-2 rounded-button bg-surface border border-border outline-none focus:border-secondary" />
        </Field>
        <Field label="Email">
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-3 py-2 rounded-button bg-surface border border-border outline-none focus:border-secondary" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date of birth">
            <input type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              className="w-full px-3 py-2 rounded-button bg-surface border border-border outline-none focus:border-secondary" />
          </Field>
          <Field label="Country">
            <input value={form.countryCode} onChange={(e) => setForm({ ...form, countryCode: e.target.value })}
              className="w-full px-3 py-2 rounded-button bg-surface border border-border outline-none focus:border-secondary" />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Role">
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full px-3 py-2 rounded-button bg-surface border border-border outline-none focus:border-secondary">
              <option value="user">user</option>
              <option value="moderator">moderator</option>
              <option value="admin">admin</option>
              <option value="super_admin">super_admin</option>
            </select>
          </Field>
          <Field label="Status">
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full px-3 py-2 rounded-button bg-surface border border-border outline-none focus:border-secondary">
              <option value="active">active</option>
              <option value="pending_verification">pending_verification</option>
              <option value="suspended">suspended</option>
              <option value="banned">banned</option>
            </select>
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.emailVerified}
            onChange={(e) => setForm({ ...form, emailVerified: e.target.checked })} />
          Email verified
        </label>
        <Field label="New password (optional — leave blank to keep current)">
          <input type="password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
            placeholder="10+ chars, upper, lower, digit, symbol"
            className="w-full px-3 py-2 rounded-button bg-surface border border-border outline-none focus:border-secondary" />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-button border border-border text-sm">Cancel</button>
          <button disabled={busy} className="px-4 py-2 rounded-button bg-primary text-sm disabled:opacity-60">
            {busy ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ─────────────── DELETE CONFIRM ─────────────── */

function ConfirmDeleteModal({
  user, busy, onCancel, onConfirm,
}: { user: UserRow; busy: boolean; onCancel: () => void; onConfirm: () => void }) {
  return (
    <Modal title="Delete user" onClose={onCancel}>
      <p className="text-sm text-muted">
        This will <strong className="text-danger">permanently deactivate</strong>{' '}
        <span className="text-white font-medium">{user.fullName}</span> ({user.email}).
        The account will be anonymised and the user will no longer be able to log in.
      </p>
      <p className="text-xs text-muted mt-2">This action is recorded in the audit log.</p>
      <div className="flex justify-end gap-2 pt-4">
        <button onClick={onCancel} className="px-4 py-2 rounded-button border border-border text-sm">Cancel</button>
        <button disabled={busy} onClick={onConfirm}
          className="px-4 py-2 rounded-button bg-danger text-sm font-medium disabled:opacity-60">
          {busy ? 'Deleting…' : 'Delete user'}
        </button>
      </div>
    </Modal>
  );
}

/* ─────────────── SHARED ─────────────── */

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 grid place-items-center p-4" onClick={onClose}>
      <div className="w-full max-w-md bg-card border border-border rounded-card p-6 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="text-muted hover:text-white"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm text-muted">
      {label}
      <div className="mt-1">{children}</div>
    </label>
  );
}