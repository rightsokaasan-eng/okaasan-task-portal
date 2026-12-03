import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Plus,
  Search,
  Trash2,
  Pencil,
  X,
  Mail,
  Phone,
  User as UserIcon,
  Download,
  RefreshCw,
  Inbox
} from 'lucide-react';

const STATUSES = ['', 'In Progress', 'Irrelevant'];
const statusLabel = (s) => (s === '' ? 'Select...' : s);

const statusClass = (s) =>
  s === 'Irrelevant'
    ? 'bg-slate-100 text-slate-600 border-slate-300'
    : s === ''
      ? 'bg-slate-50 text-slate-400 border-slate-200'
      : 'bg-indigo-50 text-indigo-700 border-indigo-200';

const FIFTEEN_DAYS_MS = 15 * 24 * 60 * 60 * 1000;
const isOlderThan15Days = (t) =>
  t.createdAt && Date.now() - new Date(t.createdAt).getTime() > FIFTEEN_DAYS_MS;

export default function SalesView({ currentUser }) {
  const isAdmin = currentUser?.role === 'admin';
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [ageTab, setAgeTab] = useState('recent'); // 'recent' | 'old'
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', contact_no: '', status: '', assigned_to: '', assigned_name: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (currentUser?.id) params.append('userId', currentUser.id);
      if (currentUser?.role) params.append('role', currentUser.role);
      const res = await fetch(`/api/sales-tasks?${params.toString()}`);
      if (res.ok) setTasks(await res.json());
    } catch (err) {
      console.error('Error fetching sales tasks:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    if (isAdmin) {
      fetch('/api/users')
        .then((r) => (r.ok ? r.json() : []))
        .then((data) => setUsers(Array.isArray(data) ? data : []))
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      const inTab = isAdmin
        ? (ageTab === 'old' ? isOlderThan15Days(t) : !isOlderThan15Days(t))
        : !isOlderThan15Days(t);
      if (!inTab) return false;
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (!q) return true;
      return [t.name, t.email, t.contact_no, t.assigned_name].some((v) =>
        String(v || '').toLowerCase().includes(q)
      );
    });
  }, [tasks, search, statusFilter, ageTab, isAdmin]);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', email: '', contact_no: '', status: '', assigned_to: '', assigned_name: '' });
    setError('');
    setIsModalOpen(true);
  };

  const openEdit = (t) => {
    setEditing(t);
    setForm({
      name: t.name,
      email: t.email || '',
      contact_no: t.contact_no || '',
      status: t.status,
      assigned_to: t.assigned_to || '',
      assigned_name: t.assigned_name || ''
    });
    setError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Name is required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const url = editing ? `/api/sales-tasks/${editing.id}` : '/api/sales-tasks';
      const res = await fetch(url, {
        method: editing ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentUser?.role
        },
        body: JSON.stringify({
          ...form,
          created_by_name: currentUser?.name,
          created_by_role: currentUser?.role
        })
      });
      const data = await res.json();
      if (res.ok) {
        setIsModalOpen(false);
        fetchData();
      } else {
        setError(data.error || 'Failed to save');
      }
    } catch {
      setError('Network error');
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (task, status) => {
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status } : t)));
    try {
      await fetch(`/api/sales-tasks/${task.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': currentUser?.role
        },
        body: JSON.stringify({ status })
      });
    } catch (err) {
      console.error('Status update failed:', err);
      fetchData();
    }
  };

  const handleDelete = async (task) => {
    if (!isAdmin) return;
    if (!window.confirm(`Delete sales contact "${task.name}"?`)) return;
    try {
      const res = await fetch(`/api/sales-tasks/${task.id}`, {
        method: 'DELETE',
        headers: { 'x-user-role': currentUser?.role }
      });
      if (res.ok) fetchData();
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const handleExport = () => {
    const rows = [
      ['Name', 'Email', 'Contact No.', 'Assigned To', 'Status'],
      ...filtered.map((t) => [
        t.name || '',
        t.email || '',
        t.contact_no || '',
        t.assigned_name || '',
        t.status || ''
      ])
    ];
    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-contacts-${ageTab === 'old' ? 'older-15days-' : ''}${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const inputCls =
    'w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:bg-white transition-all';
  const labelCls = 'block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5';

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-5 py-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center">
            <Users className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Sales Data</h3>
            <p className="text-xs text-slate-500">
              {filtered.length} contact{filtered.length !== 1 ? 's' : ''} • track outreach status
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none min-w-[160px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search name, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:bg-white w-full sm:w-56"
            />
          </div>
          {ageTab === 'recent' && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-violet-500"
          >
            <option value="All">All Status</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{statusLabel(s) === 'Select...' ? 'Not Set' : statusLabel(s)}</option>
            ))}
          </select>
          )}
          <button
            onClick={fetchData}
            title="Refresh"
            className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          {isAdmin && (
            <>
              <button
                onClick={handleExport}
                title="Export CSV"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-800 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">Export</span>
              </button>
              {ageTab === 'recent' && (
              <button
                onClick={openAdd}
                className="inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-sm transition-all cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Add Sales Task</span>
                <span className="sm:hidden">Add</span>
              </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Age tabs: recent vs older than 15 days (Admin only) */}
      {isAdmin && (
      <div className="px-4 sm:px-5 py-2 border-b border-slate-100 flex items-center gap-2">
        <div className="inline-flex items-center bg-slate-50 border border-slate-200 rounded-xl p-1">
          <button
            onClick={() => { setAgeTab('recent'); setStatusFilter('All'); }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              ageTab === 'recent'
                ? 'bg-white text-violet-700 shadow-xs border border-slate-200'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Active
          </button>
          <button
            onClick={() => { setAgeTab('old'); setStatusFilter('All'); }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              ageTab === 'old'
                ? 'bg-white text-slate-600 shadow-xs border border-slate-200'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Older than 15 Days
          </button>
        </div>
      </div>
      )}

      {/* Table */}
      {isLoading ? (
        <div className="p-12 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-violet-600 border-t-transparent"></div>
          <p className="mt-3 text-slate-500 font-medium text-sm">Loading...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center">
          <Inbox className="h-10 w-10 mx-auto text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800 mb-1">No sales contacts yet</h3>
          <p className="text-slate-500 text-sm">
            {isAdmin ? 'Click "Add Sales Task" to add your first contact.' : 'No contacts to show.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-2 px-3">Name</th>
                <th className="py-2 px-3">Email</th>
                <th className="py-2 px-3">Contact No.</th>
                <th className="py-2 px-3">Assigned To</th>
                <th className="py-2 px-3">Status</th>
                {isAdmin && <th className="py-2 px-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                        <UserIcon className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-sm font-semibold text-slate-800">{t.name}</span>
                    </div>
                  </td>
                  <td className="py-2 px-3">
                    {t.email ? (
                      isAdmin ? (
                        <a
                          href={`mailto:${t.email}`}
                          className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 hover:underline"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          {t.email}
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          {t.email}
                        </span>
                      )
                    ) : (
                      <span className="text-xs text-slate-400 italic">—</span>
                    )}
                  </td>
                  <td className="py-2 px-3">
                    {t.contact_no ? (
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        {t.contact_no}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400 italic">—</span>
                    )}
                  </td>
                  <td className="py-2 px-3">
                    {t.assigned_name ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-700 bg-violet-50 border border-violet-200 px-2 py-0.5 rounded-lg whitespace-nowrap">
                        <UserIcon className="h-3 w-3" />
                        {t.assigned_name}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400 italic">—</span>
                    )}
                  </td>
                  <td className="py-2 px-3">
                    <select
                      value={t.status}
                      onChange={(e) => updateStatus(t, e.target.value)}
                      className={`text-xs font-semibold rounded-lg px-2.5 py-1.5 border cursor-pointer focus:outline-none transition-colors ${statusClass(t.status)}`}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{statusLabel(s)}</option>
                      ))}
                    </select>
                  </td>
                  {isAdmin && (
                  <td className="py-2 px-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => openEdit(t)}
                        title="Edit"
                        className="p-1.5 rounded-lg text-slate-600 hover:text-violet-600 hover:bg-violet-50 border border-transparent hover:border-violet-200 transition-colors cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      {isAdmin && (
                        <button
                          onClick={() => handleDelete(t)}
                          title="Delete (Admin only)"
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editing ? 'Edit Sales Contact' : 'Add Sales Contact'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
                  {error}
                </div>
              )}
              <div>
                <label className={labelCls}>Name <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contact name"
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <label className={labelCls}>Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@example.com"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Contact No.</label>
                <input
                  type="tel"
                  value={form.contact_no}
                  onChange={(e) => setForm({ ...form, contact_no: e.target.value })}
                  placeholder="+91 98765 43210"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className={inputCls}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{statusLabel(s)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Assign To (Sales Person)</label>
                <select
                  value={form.assigned_to}
                  onChange={(e) => {
                    const u = users.find((x) => x.id === e.target.value);
                    setForm({ ...form, assigned_to: e.target.value, assigned_name: u ? u.name : '' });
                  }}
                  className={inputCls}
                >
                  <option value="">— Unassigned —</option>
                  {users
                    .filter((u) => u.role === 'employee' && (u.department || 'tender') === 'sales')
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}{u.department ? ` (${u.department})` : ''}
                      </option>
                    ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2 px-3 rounded-xl text-white font-bold text-sm bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 shadow-md transition-all active:scale-[0.98] cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Saving...' : editing ? 'Update Contact' : 'Add Contact'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
