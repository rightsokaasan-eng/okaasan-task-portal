import React, { useRef, useState } from 'react';
import {
  Search,
  Plus,
  Filter,
  Shield,
  User,
  CheckCircle,
  Clock,
  Play,
  FileSpreadsheet,
  Loader2,
  AlertCircle
} from 'lucide-react';

export default function FilterBar({
  statusFilter,
  onStatusChange,
  priorityFilter,
  onPriorityChange,
  searchQuery,
  onSearchChange,
  portalFilter,
  onPortalChange,
  availablePortals,
  dueFrom,
  dueTo,
  onDueFromChange,
  onDueToChange,
  onOpenAddModal,
  onImportExcel,
  onOpenPasteModal,
  isImporting = false,
  currentUser
}) {
  const isAdmin = currentUser?.role === 'admin';
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const canDrop = isAdmin && !!onImportExcel && !isImporting;

  const isExcelFile = (file) => /\.(xlsx|xls|csv)$/i.test(file?.name || '');

  const handleDragOver = (e) => {
    if (!canDrop) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (!canDrop) return;
    const file = e.dataTransfer?.files?.[0];
    if (file && isExcelFile(file)) {
      onImportExcel(file);
    }
  };

  const statuses = [
    { label: 'All Tasks', value: 'All' },
    { label: 'Pending', value: 'Pending', icon: Clock, color: 'text-amber-600' },
    { label: 'In Progress', value: 'In Progress', icon: Play, color: 'text-indigo-600' },
    { label: 'Irrelevant', value: 'Irrelevant', icon: Filter, color: 'text-slate-500' },
    { label: 'Missed', value: 'Missed', icon: AlertCircle, color: 'text-rose-600' },
    { label: 'Completed', value: 'Completed', icon: CheckCircle, color: 'text-emerald-600' }
  ];

  return (
    <div
      className={`relative bg-white rounded-2xl border p-2.5 sm:p-3 shadow-xs mb-3 space-y-2 transition-all ${
        isDragging
          ? 'border-emerald-400 ring-2 ring-emerald-300 bg-emerald-50/50'
          : 'border-slate-200'
      }`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag & Drop Overlay (Admin only) */}
      {canDrop && isDragging && (
        <div className="absolute inset-0 z-10 rounded-2xl bg-emerald-500/15 border-2 border-dashed border-emerald-500 flex items-center justify-center pointer-events-none">
          <div className="bg-white/95 px-6 py-4 rounded-2xl shadow-lg border border-emerald-200 flex items-center gap-3">
            <FileSpreadsheet className="h-8 w-8 text-emerald-600" />
            <div>
              <p className="text-sm font-bold text-emerald-800">Drop Excel file to import tasks</p>
              <p className="text-xs text-emerald-600">.xlsx, .xls or .csv</p>
            </div>
          </div>
        </div>
      )}

      {/* Top Banner explaining permissions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          {isAdmin ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-purple-50 text-purple-800 border border-purple-200 text-[11px] sm:text-xs font-semibold leading-snug">
              <Shield className="h-4 w-4 text-purple-600 shrink-0" />
              <span><span className="sm:hidden">Admin: Full access</span><span className="hidden sm:inline">Admin Mode: You have full permissions (Add, Edit & Delete Tasks)</span></span>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-800 border border-blue-200 text-[11px] sm:text-xs font-semibold leading-snug">
              <User className="h-4 w-4 text-blue-600 shrink-0" />
              <span><span className="sm:hidden">Employee: Add & Update</span><span className="hidden sm:inline">Employee Mode: You can Add and Update tasks (Delete is disabled for Employee)</span></span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Search Box */}
          <div className="relative w-full sm:w-72 lg:w-64 order-first sm:order-none">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
            />
          </div>

          {/* Import Excel Button (Admin only) */}
          {isAdmin && onImportExcel && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportExcel(file);
                  e.target.value = '';
                }}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isImporting}
                title="Upload Excel file (.xlsx/.xls/.csv) - or drag & drop it anywhere on this panel"
                className="inline-flex items-center justify-center gap-2 bg-white hover:bg-emerald-50 text-emerald-700 font-semibold text-sm px-4 py-2.5 rounded-xl border border-emerald-200 shadow-xs hover:shadow-sm transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer"
              >
                {isImporting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileSpreadsheet className="h-4 w-4" />
                )}
                <span>{isImporting ? 'Importing...' : 'Import Excel'}</span>
              </button>

            </>
          )}

          {/* Add Task Button (Available to both Admin and Employee!) */}
          <button
            onClick={onOpenAddModal}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm shadow-indigo-200 hover:shadow-md transition-all active:scale-[0.98]"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Add Tender Task</span>
          </button>
        </div>
      </div>

      {/* Clear filters row (only when filters active) */}
      {(statusFilter !== 'All' || dueFrom || dueTo || priorityFilter !== 'All' || portalFilter !== 'All') && (
        <div className="flex items-center">
          <button
            onClick={() => {
              onStatusChange?.('All');
              onPriorityChange?.('All');
              onPortalChange?.('All');
              onDueFromChange?.('');
              onDueToChange?.('');
            }}
            className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
