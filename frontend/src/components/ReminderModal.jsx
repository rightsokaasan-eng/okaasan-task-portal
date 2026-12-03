import React from 'react';
import {
  Bell,
  X,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Flame,
  Globe,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { formatDate } from '../utils/helpers';

export default function ReminderModal({
  isOpen,
  onClose,
  notifications,
  unseenCount,
  onMarkSeen,
  onResetSeen,
  currentUser
}) {
  if (!isOpen) return null;

  const unseenNotifications = notifications.filter((n) => !n.isSeen);
  const seenNotifications = notifications.filter((n) => n.isSeen);

  const handleMarkAllSeen = () => {
    const keys = unseenNotifications.map((n) => n.key);
    if (keys.length > 0) {
      onMarkSeen(keys);
    }
    onClose();
  };

  const getAlertIcon = (type) => {
    switch (type) {
      case '1_DAY_LEFT':
        return <Flame className="h-5 w-5 text-rose-500" />;
      case '2_DAYS_LEFT':
        return <Clock className="h-5 w-5 text-amber-500" />;
      case 'DUE_TODAY':
        return <AlertTriangle className="h-5 w-5 text-red-600 animate-pulse" />;
      default:
        return <AlertTriangle className="h-5 w-5 text-slate-500" />;
    }
  };

  const getAlertBadge = (type) => {
    switch (type) {
      case '1_DAY_LEFT':
        return (
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
            🔥 Due Tomorrow (1 Day Left)
          </span>
        );
      case '2_DAYS_LEFT':
        return (
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
            ⏰ Due in 2 Days
          </span>
        );
      case 'DUE_TODAY':
        return (
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-red-600 text-white shadow-xs">
            ⚡ Due Today
          </span>
        );
      default:
        return (
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
            ⚠️ Overdue
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-indigo-500/10">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center text-white shadow-md shadow-rose-200">
              <Bell className="h-5 w-5 animate-bounce" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                Due Date Reminders
                {unseenCount > 0 && (
                  <span className="text-xs font-extrabold px-2 py-0.5 bg-rose-600 text-white rounded-full">
                    {unseenCount} New
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-500">
                Logged in as <span className="font-semibold text-slate-700">{currentUser?.name}</span> ({currentUser?.role})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-white/80 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Info Notification Note */}
        <div className="px-6 py-2.5 bg-amber-50 border-b border-amber-100 text-xs text-amber-900 flex items-center justify-between gap-2">
          <span>
            ℹ️ <strong>Auto-Reminder:</strong> Pops up for tasks due in <strong>2 days</strong> and <strong>1 day</strong>. Once seen, it won't repeat on subsequent page visits.
          </span>
        </div>

        {/* Notifications List */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {notifications.length === 0 ? (
            <div className="text-center py-10">
              <div className="h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="font-bold text-slate-800">All caught up!</p>
              <p className="text-xs text-slate-500 mt-1">
                No active tasks due in 2 days or 1 day.
              </p>
            </div>
          ) : (
            <>
              {/* Unseen Reminders */}
              {unseenNotifications.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-rose-600">
                      Unseen Alerts ({unseenNotifications.length})
                    </span>
                    <button
                      onClick={handleMarkAllSeen}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 underline"
                    >
                      Mark all as seen
                    </button>
                  </div>

                  {unseenNotifications.map((notif) => (
                    <div
                      key={notif.key}
                      className="p-4 rounded-2xl border border-rose-200 bg-rose-50/40 relative hover:border-rose-300 transition-all shadow-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          {getAlertIcon(notif.type)}
                          <span className="font-mono font-bold text-xs bg-white px-2 py-0.5 rounded-lg border border-slate-200 text-slate-800 break-all">
                            {notif.project_no}
                          </span>
                          <span className="text-xs text-slate-600 flex items-center gap-1">
                            <Globe className="h-3 w-3 shrink-0" /> {notif.portal}
                          </span>
                        </div>
                        {getAlertBadge(notif.type)}
                      </div>

                      <p className="text-xs text-slate-700 font-medium mb-2">
                        {notif.message}
                      </p>

                      <div className="flex items-center justify-between pt-2 border-t border-rose-100 text-[11px] text-slate-500">
                        <span>Due Date: <strong>{formatDate(notif.due_date)}</strong></span>
                        <button
                          onClick={() => onMarkSeen([notif.key])}
                          className="px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium hover:text-indigo-600 transition-colors shadow-2xs"
                        >
                          Mark as Seen
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Already Seen Reminders History */}
              {seenNotifications.length > 0 && (
                <div className="space-y-3 pt-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Previously Seen ({seenNotifications.length})
                  </span>

                  {seenNotifications.map((notif) => (
                    <div
                      key={notif.key}
                      className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/50 opacity-80 hover:opacity-100 transition-opacity"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-xs text-slate-700">
                            {notif.project_no}
                          </span>
                          <span className="text-xs text-slate-500">
                            {notif.portal}
                          </span>
                        </div>
                        <span className="text-[10px] font-semibold text-slate-500 bg-slate-200/70 px-2 py-0.5 rounded-full">
                          ✓ Seen
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{notif.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Reset Seen (Test Helper) */}
          <button
            type="button"
            onClick={onResetSeen}
            title="Reset seen state to test popup notification again"
            className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1.5 transition-colors order-2 sm:order-1"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Seen History (Test Popup Again)</span>
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto order-1 sm:order-2 justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Close
            </button>
            {unseenNotifications.length > 0 && (
              <button
                onClick={handleMarkAllSeen}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs shadow-indigo-200 transition-all flex items-center gap-1.5"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Mark All as Seen & Dismiss</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
