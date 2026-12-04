import React, { useState } from 'react';
import {
  Calendar,
  AlertCircle,
  Clock,
  Trash2,
  Edit2,
  Lock,
  Globe,
  FileText,
  CheckCircle2,
  PlayCircle
} from 'lucide-react';
import {
  formatDate,
  getDaysRemaining,
  getPriorityBadge,
  getStatusBadge
} from '../utils/helpers';

export default function TaskTable({
  tasks,
  currentUser,
  onEditTask,
  onDeleteTask,
  onQuickStatusChange,
  onTaskPriorityChange,
  onViewProject,
  isLoading,
  // Column header filters
  statusFilter,
  onStatusFilterChange,
  priorityFilter,
  onPriorityFilterChange,
  portalFilter,
  onPortalFilterChange,
  availablePortals = [],
  dueFrom,
  dueTo,
  onDueFromChange,
  onDueToChange,
  sortKey,
  sortDir,
  onSortChange
}) {
  const isAdmin = currentUser?.role === 'admin';
  const [expandedNotes, setExpandedNotes] = useState({});
  const [openMenu, setOpenMenu] = useState(null); // 'project' | 'due' | null

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-indigo-600 border-t-transparent"></div>
        <p className="mt-3 text-slate-500 font-medium text-sm">Loading project tasks...</p>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
        <div className="h-16 w-16 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-4">
          <FileText className="h-8 w-8" />
        </div>
        <h3 className="text-lg font-bold text-slate-800 mb-1">No tasks found</h3>
        <p className="text-slate-500 text-sm max-w-md mx-auto">
          No project tasks match the current filter or search criteria. Try adjusting your filters or create a new task.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <th className="py-2 px-3 sm:px-5 relative">
                <button
                  onClick={() => setOpenMenu(openMenu === 'project' ? null : 'project')}
                  className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 hover:text-indigo-600 cursor-pointer"
                >
                  Tender / TDR No.
                  <span className="text-indigo-500">{sortKey === 'project' ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}</span>
                </button>
                {openMenu === 'project' && (
                  <div className="absolute left-3 top-full mt-1 z-30 bg-white border border-slate-200 rounded-xl shadow-lg py-1 min-w-[150px]">
                    <button onClick={() => { onSortChange?.('project', 'asc'); setOpenMenu(null); }} className={`w-full text-left px-3 py-1.5 text-xs font-medium hover:bg-slate-50 cursor-pointer ${sortKey === 'project' && sortDir === 'asc' ? 'text-indigo-600 font-bold' : 'text-slate-700'}`}>Sort A → Z</button>
                    <button onClick={() => { onSortChange?.('project', 'desc'); setOpenMenu(null); }} className={`w-full text-left px-3 py-1.5 text-xs font-medium hover:bg-slate-50 cursor-pointer ${sortKey === 'project' && sortDir === 'desc' ? 'text-indigo-600 font-bold' : 'text-slate-700'}`}>Sort Z → A</button>
                  </div>
                )}
              </th>
              <th className="py-2 px-3">
                <select
                  value={priorityFilter || 'All'}
                  onChange={(e) => onPriorityFilterChange?.(e.target.value)}
                  className="w-full bg-transparent text-[11px] font-bold uppercase tracking-wider text-slate-500 cursor-pointer focus:outline-none"
                >
                  <option value="All">Priority</option>
                  <option value="Urgent">Urgent</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </th>
              <th className="py-2 px-3">
                <select
                  value={portalFilter || 'All'}
                  onChange={(e) => onPortalFilterChange?.(e.target.value)}
                  className="w-full bg-transparent text-[11px] font-bold uppercase tracking-wider text-slate-500 cursor-pointer focus:outline-none max-w-[140px] truncate"
                >
                  <option value="All">Portal</option>
                  {availablePortals.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </th>
              <th className="py-2 px-3 relative">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setOpenMenu(openMenu === 'due' ? null : 'due')}
                    className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 hover:text-indigo-600 cursor-pointer"
                  >
                    Due
                    <span className="text-indigo-500">{sortKey === 'due' ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}</span>
                  </button>
                </div>
                {openMenu === 'due' && (
                  <div className="absolute left-3 top-full mt-1 z-30 bg-white border border-slate-200 rounded-xl shadow-lg py-1 min-w-[160px]">
                    <button onClick={() => { onSortChange?.('due', 'asc'); setOpenMenu(null); }} className={`w-full text-left px-3 py-1.5 text-xs font-medium hover:bg-slate-50 cursor-pointer ${sortKey === 'due' && sortDir === 'asc' ? 'text-indigo-600 font-bold' : 'text-slate-700'}`}>↑ Nearest Due First</button>
                    <button onClick={() => { onSortChange?.('due', 'desc'); setOpenMenu(null); }} className={`w-full text-left px-3 py-1.5 text-xs font-medium hover:bg-slate-50 cursor-pointer ${sortKey === 'due' && sortDir === 'desc' ? 'text-indigo-600 font-bold' : 'text-slate-700'}`}>↓ Latest Due First</button>
                  </div>
                )}
              </th>
              <th className="py-2 px-3">
                <select
                  value={statusFilter || 'All'}
                  onChange={(e) => onStatusFilterChange?.(e.target.value)}
                  className="w-full bg-transparent text-[11px] font-bold uppercase tracking-wider text-slate-500 cursor-pointer focus:outline-none"
                >
                  <option value="All">Status</option>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Irrelevant">Irrelevant</option>
                  <option value="Missed">Missed</option>
                  <option value="Completed">Completed</option>
                </select>
              </th>
              <th className="py-2 px-3">Notes</th>
              <th className="py-2 px-3 sm:px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {tasks.map((task) => {
              const priorityStyle = getPriorityBadge(task.priority);
              const statusStyle = getStatusBadge(task.status);
              const daysRemaining = getDaysRemaining(task.due_date);
              const isCompleted = task.status === 'Completed';

              // Due reminder highlights
              let dueBadge = null;
              if (!isCompleted && daysRemaining !== null) {
                if (daysRemaining === 2) {
                  dueBadge = (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 animate-pulse-subtle">
                      <Clock className="h-3 w-3" /> 2 Days Left
                    </span>
                  );
                } else if (daysRemaining === 1) {
                  dueBadge = (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 animate-pulse-subtle">
                      <AlertCircle className="h-3 w-3" /> Due Tomorrow
                    </span>
                  );
                } else if (daysRemaining === 0) {
                  dueBadge = (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-600 text-white shadow-xs">
                      <AlertCircle className="h-3 w-3" /> Due Today
                    </span>
                  );
                } else if (daysRemaining < 0) {
                  dueBadge = (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                      Overdue ({Math.abs(daysRemaining)}d)
                    </span>
                  );
                }
              }

              return (
                <tr
                  key={task.id}
                  className="hover:bg-slate-50/60 transition-colors group"
                >
                  {/* TDR No. for non-GEM rows; GEM tender no. stays as project no. */}
                  <td className="py-2 px-3 sm:px-5 whitespace-nowrap">
                    {(() => {
                      // GEM tender id -> show tender no.; others -> TDR no. (fallback: tender no.)
                      const isGem = /gem/i.test(task.project_no || '');
                      let tdr = task.extra_data?.TDR;
                      if (tdr == null || tdr === '') {
                        const idx = (task.excel_headers || []).findIndex((h) => /^tdr$/i.test(h));
                        if (idx !== -1) tdr = task.excel_row?.[idx];
                      }
                      let displayNo = isGem
                        ? task.project_no
                        : ((tdr && String(tdr).trim()) || (/^ROW-\d+$/.test(task.project_no || '') ? '' : task.project_no));
                      if (!displayNo || /^ROW-\d+$/.test(displayNo)) return <span className="text-slate-300 text-xs">—</span>;
                      return (
                        <button
                          onClick={() => onViewProject && onViewProject(task.project_no)}
                          title="Click to view all details for this project"
                          className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-1 rounded-lg text-xs border border-slate-200 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-300 transition-colors cursor-pointer"
                        >
                          {displayNo}
                        </button>
                      );
                    })()}
                  </td>

                  {/* Priority - editable dropdown per task */}
                  <td className="py-2 px-3 whitespace-nowrap">
                    <select
                      value={task.priority}
                      onChange={(e) => onTaskPriorityChange?.(task.id, e.target.value)}
                      className={`text-xs font-semibold rounded-lg px-2 py-1 border cursor-pointer focus:outline-none transition-colors ${priorityStyle.bg}`}
                    >
                      <option value="Urgent">Urgent</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </td>

                  {/* Portal */}
                  <td className="py-2 px-3 whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-slate-100/80 px-2.5 py-1 rounded-lg">
                      <Globe className="h-3.5 w-3.5 text-slate-500" />
                      {task.portal}
                    </div>
                  </td>

                  {/* Due Date & Reminder Badge */}
                  <td className="py-2 px-3 whitespace-nowrap">
                    <div className="flex flex-col gap-1">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {formatDate(task.due_date)}
                      </div>
                      {dueBadge}
                    </div>
                  </td>

                  {/* Status with quick switcher */}
                  <td className="py-2 px-3 whitespace-nowrap">
                    <select
                      value={task.status}
                      onChange={(e) => onQuickStatusChange(task.id, e.target.value)}
                      className={`text-xs font-semibold rounded-lg px-2.5 py-1 border cursor-pointer focus:outline-none transition-colors ${statusStyle.bg}`}
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Irrelevant">Irrelevant</option>
                      <option value="Missed">Missed</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </td>

                  {/* Notes */}
                  <td className="py-2 px-3 max-w-xs sm:max-w-md">
                    {task.notes ? (
                      <div className="max-w-sm">
                        <p
                          className={`text-xs text-slate-600 ${expandedNotes[task.id] ? 'whitespace-pre-wrap break-words' : 'truncate whitespace-nowrap'}`}
                          title={task.notes}
                        >
                          {task.notes}
                        </p>
                        {task.notes.length > 120 && (
                          <button
                            onClick={() =>
                              setExpandedNotes((prev) => ({ ...prev, [task.id]: !prev[task.id] }))
                            }
                            className="mt-0.5 text-[10px] font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
                          >
                            {expandedNotes[task.id] ? 'Show less' : 'Read more'}
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="italic text-slate-400 text-xs">No notes provided</span>
                    )}
                  </td>

                  {/* Actions (Admin vs Employee permissions) */}
                  <td className="py-2 px-3 sm:px-5 whitespace-nowrap text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {/* Edit Button: Both Admin and Employee can edit */}
                      <button
                        onClick={() => onEditTask(task)}
                        title="Edit Task Details"
                        className="p-1.5 rounded-lg text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 border border-transparent hover:border-indigo-200 transition-colors"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>

                      {/* Delete Button: ADMIN ONLY */}
                      {isAdmin ? (
                        <button
                          onClick={() => onDeleteTask(task)}
                          title="Admin Action: Delete Task"
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ) : (
                        <div
                          title="Employee Restriction: Only Admin can delete tasks"
                          className="p-1.5 rounded-lg text-slate-400 bg-slate-100 cursor-not-allowed border border-slate-200 flex items-center gap-1"
                        >
                          <Lock className="h-3.5 w-3.5 text-slate-400" />
                          <span className="text-[10px] font-semibold text-slate-400 hidden xl:inline">
                            Admin only
                          </span>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
