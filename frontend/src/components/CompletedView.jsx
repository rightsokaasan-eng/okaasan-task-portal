import React, { useState, useEffect, useMemo } from 'react';
import { Trophy, RefreshCw, Search, CheckCircle2, Inbox } from 'lucide-react';
import { formatDate } from '../utils/helpers';

const QUALIFICATION_OPTIONS = ['', 'Qualified', 'Disqualified'];
const RA_OPTIONS = ['', 'RA', 'Non-RA'];
const RESULT_OPTIONS = ['', 'Winning', 'Lose'];

const selectClass = (value, colorMap) =>
  `text-xs font-semibold rounded-lg px-2 py-1.5 border cursor-pointer focus:outline-none transition-colors ${
    value ? colorMap[value] : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
  }`;

const QUAL_COLORS = {
  Qualified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Disqualified: 'bg-rose-50 text-rose-700 border-rose-200'
};
const RA_COLORS = {
  RA: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Non-RA': 'bg-slate-100 text-slate-600 border-slate-300'
};
const RESULT_COLORS = {
  Winning: 'bg-amber-50 text-amber-700 border-amber-300',
  Lose: 'bg-slate-100 text-slate-500 border-slate-300'
};

export default function CompletedView({ currentUser, refreshKey }) {
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [portalFilter, setPortalFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/tasks');
      if (res.ok) {
        const data = await res.json();
        setTasks(data.filter((t) => t.status === 'Completed'));
      }
    } catch (err) {
      console.error('Error fetching completed tasks:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const portals = useMemo(() => {
    const set = new Set();
    tasks.forEach((t) => t.portal && set.add(t.portal));
    return [...set].sort();
  }, [tasks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (priorityFilter !== 'All' && t.priority !== priorityFilter) return false;
      if (portalFilter !== 'All' && t.portal !== portalFilter) return false;
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (!q) return true;
      return [t.project_no, t.portal, t.notes, t.extra_data && JSON.stringify(t.extra_data)]
        .some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [tasks, search, priorityFilter, portalFilter, statusFilter]);

  const updateField = async (task, field, value) => {
    setSavingId(task.id);
    // optimistic update
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, [field]: value } : t)));
    try {
      await fetch(`/api/tasks/${task.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: value })
      });
    } catch (err) {
      console.error('Update failed:', err);
      fetchData();
    } finally {
      setSavingId(null);
    }
  };

  const renderSelect = (task, field, options, colors) => (
    <select
      value={task[field] || ''}
      disabled={savingId === task.id}
      onChange={(e) => updateField(task, field, e.target.value)}
      className={`${selectClass(task[field], colors)} disabled:opacity-50`}
    >
      {options.map((o) => (
        <option key={o} value={o}>
          {o || '— Select —'}
        </option>
      ))}
    </select>
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Header */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <Trophy className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Completed Tenders</h3>
            <p className="text-xs text-slate-500">
              {filtered.length} completed • mark qualification, RA & result
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none min-w-[160px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search tender no, portal..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white w-full sm:w-56"
            />
          </div>
          <button
            onClick={fetchData}
            title="Refresh"
            className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="px-4 sm:px-6 py-3 border-b border-slate-100 flex flex-wrap items-center gap-2">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="All">All Status</option>
          <option value="Completed">Completed</option>
          <option value="In Progress">In Progress</option>
          <option value="Pending">Pending</option>
          <option value="Missed">Missed</option>
          <option value="Irrelevant">Irrelevant</option>
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="All">All Priority</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
          <option value="Urgent">Urgent</option>
        </select>
        <select
          value={portalFilter}
          onChange={(e) => setPortalFilter(e.target.value)}
          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 max-w-[180px] truncate"
        >
          <option value="All">All Portals</option>
          {portals.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        {(priorityFilter !== 'All' || portalFilter !== 'All' || statusFilter !== 'All') && (
          <button
            onClick={() => { setPriorityFilter('All'); setPortalFilter('All'); setStatusFilter('All'); }}
            className="text-[11px] font-bold text-emerald-600 hover:text-emerald-800 underline cursor-pointer"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="p-12 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-emerald-600 border-t-transparent"></div>
          <p className="mt-3 text-slate-500 font-medium text-sm">Loading...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center">
          <Inbox className="h-10 w-10 mx-auto text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800 mb-1">No completed tenders</h3>
          <p className="text-slate-500 text-sm">Completed tasks will appear here with action dropdowns.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-4">Tender / TDR No.</th>
                <th className="py-2.5 px-4">Portal</th>
                <th className="py-2.5 px-4">Due Date</th>
                <th className="py-2.5 px-4">Qualification</th>
                <th className="py-2.5 px-4">RA Status</th>
                <th className="py-2.5 px-4">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((task) => (
                <tr key={task.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3 px-4 whitespace-nowrap">
                    {(() => {
                      // GEM rows -> tender/project no; others -> TDR no.
                      const isGem = /^GEM\//i.test(task.project_no || '');
                      let displayNo = task.project_no;
                      if (!isGem) {
                        let tdr = task.extra_data?.TDR;
                        if (tdr == null || tdr === '') {
                          const idx = (task.excel_headers || []).findIndex((h) => /^tdr$/i.test(h));
                          if (idx !== -1) tdr = task.excel_row?.[idx];
                        }
                        displayNo = tdr || (/^ROW-\d+$/.test(task.project_no) ? '' : task.project_no);
                      }
                      if (!displayNo || /^ROW-\d+$/.test(displayNo)) return <span className="text-slate-300 text-xs">—</span>;
                      return (
                        <span className="font-mono font-bold text-[11px] text-indigo-800 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-lg">
                          {displayNo}
                        </span>
                      );
                    })()}
                  </td>
                  <td className="py-3 px-4">
                    <span className="text-xs font-medium text-slate-700">{task.portal}</span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      {formatDate(task.due_date)}
                    </span>
                  </td>
                  <td className="py-3 px-4">{renderSelect(task, 'qualification', QUALIFICATION_OPTIONS, QUAL_COLORS)}</td>
                  <td className="py-3 px-4">{renderSelect(task, 'ra_status', RA_OPTIONS, RA_COLORS)}</td>
                  <td className="py-3 px-4">{renderSelect(task, 'result', RESULT_OPTIONS, RESULT_COLORS)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
