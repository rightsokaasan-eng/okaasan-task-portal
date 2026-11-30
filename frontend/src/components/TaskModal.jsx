import React, { useState, useEffect } from 'react';
import { X, Calendar, Globe, AlertCircle, FileText, Hash, Check } from 'lucide-react';

export default function TaskModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  currentUser
}) {
  const isEditing = Boolean(initialData);

  const [formData, setFormData] = useState({
    project_no: '',
    priority: 'Medium',
    portal: '',
    due_date: '',
    status: 'Pending',
    notes: ''
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialData) {
      setFormData({
        project_no: initialData.project_no || '',
        priority: initialData.priority || 'Medium',
        portal: initialData.portal || '',
        due_date: initialData.due_date || '',
        status: initialData.status || 'Pending',
        notes: initialData.notes || ''
      });
    } else {
      // Default due date is tomorrow for quick testing
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const defaultDueDate = tomorrow.toISOString().split('T')[0];

      setFormData({
        project_no: '',
        priority: 'Medium',
        portal: 'Client Portal',
        due_date: defaultDueDate,
        status: 'Pending',
        notes: ''
      });
    }
    setErrors({});
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const validate = () => {
    const errs = {};
    if (!formData.project_no.trim()) errs.project_no = 'Project No. is required';
    if (!formData.portal.trim()) errs.portal = 'Portal is required';
    if (!formData.due_date) errs.due_date = 'Due Date is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      ...formData,
      created_by_role: currentUser?.role || 'employee',
      created_by_name: currentUser?.name || 'User'
    });
  };

  const portalSuggestions = [
    'Client Portal',
    'Upwork',
    'Freelancer',
    'Internal CRM',
    'Fiverr',
    'Partner Portal'
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden transition-all">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {isEditing ? 'Edit Project Task' : 'Create New Project Task'}
            </h2>
            <p className="text-xs text-slate-500">
              {isEditing
                ? 'Update project details, status or notes'
                : `Adding as ${currentUser?.name} (${currentUser?.role?.toUpperCase()})`}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Row 1: Project No & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Project No. <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Hash className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="e.g. PRJ-204"
                  value={formData.project_no}
                  onChange={(e) =>
                    setFormData({ ...formData, project_no: e.target.value })
                  }
                  className={`w-full pl-9 pr-3 py-2 bg-slate-50 border rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    errors.project_no ? 'border-rose-400 bg-rose-50/50' : 'border-slate-200'
                  }`}
                />
              </div>
              {errors.project_no && (
                <p className="text-xs text-rose-500 mt-1">{errors.project_no}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Priority <span className="text-rose-500">*</span>
              </label>
              <select
                value={formData.priority}
                onChange={(e) =>
                  setFormData({ ...formData, priority: e.target.value })
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Low">🌱 Low</option>
                <option value="Medium">🔹 Medium</option>
                <option value="High">⚡ High</option>
                <option value="Urgent">🔥 Urgent</option>
              </select>
            </div>
          </div>

          {/* Row 2: Portal with Quick Suggestions */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Portal <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Globe className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="e.g. Upwork, Freelancer, Client Portal"
                value={formData.portal}
                onChange={(e) =>
                  setFormData({ ...formData, portal: e.target.value })
                }
                className={`w-full pl-9 pr-3 py-2 bg-slate-50 border rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  errors.portal ? 'border-rose-400 bg-rose-50/50' : 'border-slate-200'
                }`}
              />
            </div>
            {errors.portal && (
              <p className="text-xs text-rose-500 mt-1">{errors.portal}</p>
            )}

            {/* Quick chips */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {portalSuggestions.map((p) => (
                <button
                  type="button"
                  key={p}
                  onClick={() => setFormData({ ...formData, portal: p })}
                  className={`text-[11px] font-medium px-2 py-0.5 rounded-lg border transition-colors ${
                    formData.portal === p
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Row 3: Due Date & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Due Date <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Calendar className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  value={formData.due_date}
                  onChange={(e) =>
                    setFormData({ ...formData, due_date: e.target.value })
                  }
                  className={`w-full pl-9 pr-3 py-2 bg-slate-50 border rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    errors.due_date ? 'border-rose-400 bg-rose-50/50' : 'border-slate-200'
                  }`}
                />
              </div>
              {errors.due_date && (
                <p className="text-xs text-rose-500 mt-1">{errors.due_date}</p>
              )}
              <p className="text-[11px] text-slate-400 mt-1">
                Trigger alerts 2 days and 1 day prior.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="Pending">⏳ Pending</option>
                <option value="In Progress">🚀 In Progress</option>
                <option value="Irrelevant">🚫 Irrelevant</option>
                <option value="Missed">❌ Missed</option>
                <option value="Completed">✅ Completed</option>
              </select>
            </div>
          </div>

          {/* Row 4: Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Notes / Instructions
            </label>
            <textarea
              rows={3}
              placeholder="Add key deliverables, task instructions or client notes..."
              value={formData.notes}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          {/* Modal Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm shadow-indigo-200 transition-all active:scale-[0.98]"
            >
              {isEditing ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
