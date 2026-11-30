import React from 'react';
import {
  X,
  FolderOpen,
  Calendar,
  Globe,
  FileText,
  Clock,
  CheckCircle2,
  PlayCircle,
  AlertCircle,
  User
} from 'lucide-react';
import { formatDate, getDaysRemaining, getPriorityBadge, getStatusBadge } from '../utils/helpers';

export default function ProjectDetailsModal({ isOpen, onClose, projectDetails }) {
  if (!isOpen || !projectDetails) return null;

  const { projectNo, tasks } = projectDetails;

  const StatusIcon = ({ status }) => {
    if (status === 'Completed') return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />;
    if (status === 'In Progress') return <PlayCircle className="h-3.5 w-3.5 text-indigo-500" />;
    return <Clock className="h-3.5 w-3.5 text-amber-500" />;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4 bg-gradient-to-r from-indigo-50 to-purple-50">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
              <FolderOpen className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Project <span className="font-mono text-indigo-700">{projectNo}</span>
              </h3>
              <p className="text-xs text-slate-500">
                {tasks.length} task{tasks.length !== 1 ? 's' : ''} found for this project number
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-white/70 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Task list */}
        <div className="overflow-y-auto p-5 space-y-3">
          {tasks.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-sm">
              <AlertCircle className="h-8 w-8 mx-auto mb-2 text-slate-300" />
              No tasks found with this exact project number.
            </div>
          ) : (
            tasks.map((task) => {
              const priorityStyle = getPriorityBadge(task.priority);
              const statusStyle = getStatusBadge(task.status);
              const daysRemaining = getDaysRemaining(task.due_date);

              return (
                <div
                  key={task.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${priorityStyle.bg}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${priorityStyle.dot}`} />
                      {task.priority}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${statusStyle.bg}`}
                    >
                      <StatusIcon status={task.status} />
                      {task.status}
                    </span>
                    {daysRemaining !== null && task.status !== 'Completed' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                        <Calendar className="h-3 w-3" />
                        {daysRemaining === 0
                          ? 'Due Today'
                          : daysRemaining === 1
                          ? 'Due Tomorrow'
                          : daysRemaining === 2
                          ? '2 Days Left'
                          : daysRemaining < 0
                          ? `${Math.abs(daysRemaining)}d Overdue`
                          : `${daysRemaining}d left`}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Globe className="h-3.5 w-3.5 text-slate-400" />
                      <span className="font-medium text-slate-500">Portal:</span>
                      <span className="font-semibold text-slate-800">{task.portal}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <span className="font-medium text-slate-500">Due Date:</span>
                      <span className="font-semibold text-slate-800">{formatDate(task.due_date)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 sm:col-span-2">
                      <FileText className="h-3.5 w-3.5 text-slate-400" />
                      <span className="font-medium text-slate-500">Notes:</span>
                      <span className="text-slate-700">{task.notes || '—'}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-slate-400" />
                      <span className="font-medium text-slate-500">Added by:</span>
                      <span className="font-semibold text-slate-800">
                        {task.created_by_name} ({task.created_by_role})
                      </span>
                    </div>
                    {task.createdAt && (
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        <span className="font-medium text-slate-500">Created:</span>
                        <span className="font-semibold text-slate-800">
                          {new Date(task.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Extra Excel columns (Tender ID, Amount, Location, etc.) */}
                  {task.extra_data && Object.keys(task.extra_data).length > 0 && (
                    <div className="pt-2 mt-1 border-t border-slate-200/70 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
                      {Object.entries(task.extra_data)
                        .filter(([, v]) => v !== '' && v != null)
                        .map(([key, value]) => (
                          <div key={key} className="flex items-start gap-1.5 text-[11px]">
                            <span className="font-medium text-slate-400 shrink-0">{key}:</span>
                            <span className="text-slate-700 break-words">{String(value)}</span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
