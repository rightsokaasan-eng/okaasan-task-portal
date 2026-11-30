import React, { useState } from 'react';
import { X, ClipboardPaste, FileSpreadsheet, AlertCircle } from 'lucide-react';

// Convert pasted text (Google Sheets copies as TAB-separated values) into a CSV File
const pastedTextToCsvFile = (text) => {
  const looksTsv = text.includes('\t');
  const rows = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((line) => line.trim() !== '');

  const csvRows = rows.map((line) => {
    const cells = looksTsv ? line.split('\t') : line.split(',');
    return cells
      .map((cell) => {
        const c = cell.trim();
        return /[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c;
      })
      .join(',');
  });

  const csv = csvRows.join('\n');
  return new File([csv], 'pasted-data.csv', { type: 'text/csv' });
};

export default function PasteDataModal({ isOpen, onClose, onSubmit, isImporting }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!text.trim()) {
      setError('Please paste some data first.');
      return;
    }
    onSubmit(pastedTextToCsvFile(text));
    setText('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden animate-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4 bg-gradient-to-r from-emerald-50 to-teal-50">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <ClipboardPaste className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Paste Data from Google Sheets</h3>
              <p className="text-xs text-slate-500">Copy cells in Google Sheets, then paste below</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-white/70 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 leading-relaxed">
            <p className="font-semibold text-slate-700 mb-1">How to use:</p>
            <ol className="list-decimal list-inside space-y-0.5">
              <li>Google Sheets mein apna data select karo</li>
              <li><kbd className="px-1 py-0.5 bg-white border border-slate-300 rounded text-[10px] font-mono">Ctrl+C</kbd> se copy karo</li>
              <li>Niche wale box mein <kbd className="px-1 py-0.5 bg-white border border-slate-300 rounded text-[10px] font-mono">Ctrl+V</kbd> se paste karo</li>
              <li>Pehli row mein headers hone chahiye (Project No, Priority, Portal, Due Date, Status, Notes)</li>
            </ol>
          </div>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={'Project No\tPriority\tPortal\tDue Date\tStatus\tNotes\nPRJ-100\tHigh\tNHAI\t30-11-2026\tIn Progress\tBridge work'}
            rows={8}
            className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white resize-y"
          />
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Duplicates automatically skip honge
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isImporting}
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition-all disabled:opacity-60 flex items-center gap-2"
            >
              {isImporting ? (
                <span className="inline-block animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
              ) : (
                <ClipboardPaste className="h-4 w-4" />
              )}
              <span>Import Pasted Data</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
