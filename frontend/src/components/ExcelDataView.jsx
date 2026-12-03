import React, { useState, useEffect, useMemo } from 'react';
import { FileSpreadsheet, RefreshCw, Search, Inbox } from 'lucide-react';
import { formatDate, getPriorityBadge, getStatusBadge, getDaysRemaining } from '../utils/helpers';

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

// Renders imported Excel data in a clean, readable report:
// exact Excel columns/order/values, with smart formatting for known fields.
export default function ExcelDataView({ currentUser, refreshKey }) {
  const [rows, setRows] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [expandedCells, setExpandedCells] = useState({}); // { "rowId|header": true }

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/tasks');
      if (res.ok) {
        const data = await res.json();
        setRows(
          data.filter(
            (t) =>
              // Sheet 1 (index 0) rows + legacy rows without sheet info.
              // Sheet 2+ rows belong to Task View.
              (t.source_sheet_index == null || t.source_sheet_index === 0 || t.source_sheet_index === -1) &&
              ((t.excel_headers && t.excel_headers.length > 0) ||
                (t.extra_data && Object.keys(t.extra_data).length > 0))
          )
        );
      }
    } catch (err) {
      console.error('Error fetching excel data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const columns = useMemo(() => {
    const hasRaw = rows.some((r) => r.excel_headers && r.excel_headers.length > 0);

    if (!hasRaw) {
      // Old imports: show tender columns ONLY where data exists
      const known = [
        'TDR', 'Tendering Authority', 'Tender Brief', 'Document Fees', 'EMD (₹)',
        'Tender Amount (₹)', 'Location', 'State', 'Due Date', 'Tender No', 'Address',
        'Contact Email', 'Tender ID', 'Pub Date', 'Exemption', 'Quantity',
        'Information Source', 'Remarks', 'TO DO', 'IN PROGRESS', 'DONE',
        '% COMPLETE', 'CHART'
      ];
      const hasData = (name) => {
        if (rows.some((r) => {
          const v = r.extra_data?.[name];
          return v !== '' && v != null;
        })) return true;
        const n = norm(name);
        if (n.includes('project') || n === 'tenderno' || n === 'tdr' || n === 'tenderid') {
          return rows.some((r) => r.project_no);
        }
        if (n.includes('authority') || n.includes('portal')) {
          return rows.some((r) => r.portal && r.portal !== 'Imported');
        }
        if (n === 'duedate' || n.includes('due')) return rows.some((r) => r.due_date);
        if (n.includes('status') || n === 'stage') return rows.some((r) => r.status);
        if (n.includes('prior')) return rows.some((r) => r.priority);
        if (n.includes('note') || n.includes('remark') || n.includes('brief') || n.includes('desc')) {
          return rows.some((r) => r.notes);
        }
        return false;
      };
      const visible = known.filter(hasData);
      const visibleNorm = new Set(visible.map(norm));
      const extra = [];
      const seenExtra = new Set();
      rows.forEach((r) =>
        Object.keys(r.extra_data || {}).forEach((k) => {
          if (!seenExtra.has(k) && !visibleNorm.has(norm(k))) {
            seenExtra.add(k);
            extra.push(k);
          }
        })
      );
      return [...visible, ...extra];
    }

    const seen = new Set();
    const cols = [];
    rows.forEach((r) => {
      const headers = r.excel_headers && r.excel_headers.length ? r.excel_headers : Object.keys(r.extra_data || {});
      headers.forEach((h) => {
        if (h && !seen.has(h)) {
          seen.add(h);
          cols.push(h);
        }
      });
    });
    return cols;
  }, [rows]);

  const getCellValue = (row, header) => {
    if (row.excel_headers && row.excel_row) {
      const idx = row.excel_headers.indexOf(header);
      if (idx !== -1) return row.excel_row[idx];
    }
    if (/^project no\.?$/i.test(header)) return row.project_no;
    if (header in (row.extra_data || {})) return row.extra_data[header];
    const n = norm(header);
    if (n.includes('project') || n === 'tenderno' || n === 'tdr' || n === 'tenderid') return row.project_no;
    if (n.includes('prior')) return row.priority;
    if (n.includes('portal') || n.includes('authority')) return row.portal;
    if (n === 'duedate' || n.includes('due')) return row.due_date ? formatDate(row.due_date) : '';
    if (n.includes('date') && !n.includes('update') && !n.includes('pub') && !n.includes('created')) {
      return row.due_date ? formatDate(row.due_date) : '';
    }
    if (n.includes('status') || n === 'stage') return row.status;
    if (n.includes('note') || n.includes('remark') || n.includes('brief') || n.includes('desc')) return row.notes;
    return '';
  };

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      columns.some((c) => String(getCellValue(r, c) ?? '').toLowerCase().includes(q)) ||
      String(r.project_no).toLowerCase().includes(q)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, search, columns]);

  // Smart cell renderer based on column meaning
  const renderCell = (row, header) => {
    const cellKey = `${row.id || ''}|${header}`;
    const isExpanded = !!expandedCells[cellKey];
    const toggleExpand = () =>
      setExpandedCells((prev) => ({ ...prev, [cellKey]: !prev[cellKey] }));
    const raw = getCellValue(row, header);
    const text = raw === '' || raw == null ? '' : String(raw);
    const n = norm(header);

    if (!text) return <span className="text-slate-300">—</span>;

    // Project / Tender number -> bold mono chip
    if (n.includes('project') || n === 'tenderno' || n === 'tdr' || n === 'tenderid') {
      return (
        <span className="inline-block font-mono font-bold text-[11px] text-indigo-800 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-lg whitespace-nowrap">
          {text}
        </span>
      );
    }

    // Priority -> colored badge
    if (n.includes('prior')) {
      const s = getPriorityBadge(text);
      return (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${s.bg}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
          {text}
        </span>
      );
    }

    // Portal / Authority -> subtle chip
    if (n.includes('portal') || n.includes('authority')) {
      return (
        <span className="inline-block text-[11px] font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded-lg whitespace-nowrap">
          {text}
        </span>
      );
    }

    // Due date -> formatted + overdue highlight
    if (n === 'duedate' || n.includes('due')) {
      const days = row.due_date ? getDaysRemaining(row.due_date) : null;
      const overdue = days !== null && days < 0;
      const urgent = days !== null && days <= 2;
      return (
        <span
          className={`inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap ${
            overdue ? 'text-rose-600' : urgent ? 'text-amber-600' : 'text-slate-700'
          }`}
        >
          {text}
          {overdue && <span className="text-[9px] font-bold text-rose-500">OVERDUE</span>}
        </span>
      );
    }

    // Status -> badge
    if (n.includes('status') || n === 'stage') {
      const s = getStatusBadge(text);
      return (
        <span className={`inline-flex px-2 py-0.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap ${s.bg}`}>
          {text}
        </span>
      );
    }

    // % COMPLETE -> progress bar
    if (n.includes('percent') || n.includes('pct') || n === 'complete') {
      const pct = parseFloat(String(text).replace(/[^0-9.]/g, ''));
      if (!isNaN(pct)) {
        const color = pct >= 100 ? 'bg-emerald-500' : pct > 0 ? 'bg-indigo-500' : 'bg-slate-300';
        return (
          <div className="flex items-center gap-2 min-w-[90px]">
            <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
            </div>
            <span className="text-[11px] font-bold text-slate-600 w-9 text-right">{pct}%</span>
          </div>
        );
      }
    }

    // TO DO / IN PROGRESS / DONE -> count chips
    if (n === 'todo' || n === 'inprogress' || n === 'done') {
      return (
        <span className="inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
          {text}
        </span>
      );
    }

    // Money columns -> ₹ formatted
    if (n.includes('emd') || n.includes('amount') || n.includes('fees') || n.includes('price') || n.includes('cost')) {
      const num = parseFloat(String(text).replace(/[^0-9.\-]/g, ''));
      if (!isNaN(num)) {
        return <span className="text-[11px] font-semibold text-slate-700 whitespace-nowrap">₹{num.toLocaleString('en-IN')}</span>;
      }
    }

    // Any long text -> single-line truncate, expands in place on "Read more"
    if (text.length > 60) {
      return (
        <div className="max-w-[320px]">
          <p className={`text-xs text-slate-700 ${isExpanded ? 'whitespace-pre-wrap break-words' : 'truncate whitespace-nowrap'}`} title={isExpanded ? undefined : text}>
            {text}
          </p>
          <button
            onClick={toggleExpand}
            className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
          >
            {isExpanded ? 'Show less' : 'Read more'}
          </button>
        </div>
      );
    }
    return <span className="text-xs text-slate-700 whitespace-nowrap">{text}</span>;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Header bar */}
      <div className="px-4 sm:px-5 py-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <FileSpreadsheet className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Imported Excel Data</h3>
            <p className="text-xs text-slate-500">
              {filteredRows.length} row{filteredRows.length !== 1 ? 's' : ''} • {columns.length} columns
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none min-w-[160px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search any column..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white w-full sm:w-56"
            />
          </div>
          <button
            onClick={fetchData}
            title="Refresh data"
            className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Report table */}
      {isLoading ? (
        <div className="p-12 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-emerald-600 border-t-transparent"></div>
          <p className="mt-3 text-slate-500 font-medium text-sm">Loading Excel data...</p>
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="p-12 text-center">
          <Inbox className="h-10 w-10 mx-auto text-slate-300 mb-3" />
          <h3 className="text-base font-bold text-slate-800 mb-1">No Excel data yet</h3>
          <p className="text-slate-500 text-sm max-w-md mx-auto">
            {rows.length === 0
              ? 'Import an Excel file or paste Google Sheets data using the buttons in Task View.'
              : 'No rows match your search.'}
          </p>
        </div>
      ) : (
        <div className="overflow-auto max-h-[65vh]">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-10">
              <tr className="bg-slate-50 border-b border-slate-200">
                {columns.map((c) => (
                  <th
                    key={c}
                    className="py-2.5 px-3 text-[10px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap border-r border-slate-100 last:border-r-0"
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.map((row, ri) => (
                <tr key={row.id || ri} className={`transition-colors hover:bg-indigo-50/40 ${ri % 2 === 1 ? 'bg-slate-50/40' : ''}`}>
                  {columns.map((c) => (
                    <td key={c} className="py-2 px-3 align-middle border-r border-slate-50 last:border-r-0">
                      {renderCell(row, c)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
