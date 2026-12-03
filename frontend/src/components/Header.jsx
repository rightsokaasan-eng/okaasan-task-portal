import React, { useState } from 'react';
import {
  Bell,
  ChevronDown,
  LogOut,
  Sun,
  Moon
} from 'lucide-react';

export default function Header({
  currentUser,
  users,
  onSwitchUser,
  unseenCount,
  onOpenReminderModal,
  onLogout
}) {
  const isAdmin = currentUser?.role === 'admin';
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.add('theme-anim');
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
    setTimeout(() => document.documentElement.classList.remove('theme-anim'), 400);
  };

  return (
    <header className="bg-white/75 backdrop-blur-md border-b border-slate-200/70 sticky top-0 z-30 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          {/* Logo and Brand */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="h-9 sm:h-11 px-2 py-1 bg-white rounded-xl border border-slate-200 shadow-xs flex items-center justify-center shrink-0">
              <img src="/okaasan-logo.jpg" alt="OKAASAN" className="h-6 sm:h-8 w-auto object-contain" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight truncate">
                  OKAASAN
                </h1>
                <span className="hidden md:inline-flex text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 whitespace-nowrap">
                  Task Portal
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">
                Project Portal & Role-Based Task Management
              </p>
            </div>
          </div>

          {/* Right Controls: Theme Toggle + Notification Bell + User Profile / Role Selector + Logout */}
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2.5 rounded-xl border bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notification Reminder Bell */}
            <button
              onClick={onOpenReminderModal}
              title={
                unseenCount > 0
                  ? `${unseenCount} Due Date Reminders waiting!`
                  : 'Check Due Date Reminders'
              }
              className={`relative p-2.5 rounded-xl border transition-all flex items-center justify-center cursor-pointer ${
                unseenCount > 0
                  ? 'bg-amber-50 border-amber-300 text-amber-700 hover:bg-amber-100 shadow-sm animate-pulse-subtle'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Bell className="h-5 w-5" />
              {unseenCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 bg-rose-600 text-white text-[11px] font-bold rounded-full flex items-center justify-center shadow-md animate-bounce">
                  {unseenCount}
                </span>
              )}
            </button>

            {/* Role & User Switcher */}
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="hidden md:flex flex-col items-end">
                <span className="text-sm font-semibold text-slate-800 leading-tight">
                  {currentUser?.name}
                </span>
                <span
                  className={`text-[11px] font-bold tracking-wide uppercase px-1.5 py-0.2 rounded mt-0.5 ${
                    isAdmin
                      ? 'bg-purple-100 text-purple-800 border border-purple-200'
                      : 'bg-blue-100 text-blue-800 border border-blue-200'
                  }`}
                >
                  {isAdmin ? '🛡️ Admin Panel' : '👤 Employee Panel'}
                </span>
              </div>

              {/* User switcher dropdown - Admin only. Employees only see their own name. */}
              {isAdmin && (
                <div className="relative">
                  <select
                    value={currentUser?.id}
                    onChange={(e) => {
                      const selected = users.find(
                        (u) => u.id === parseInt(e.target.value, 10)
                      );
                      if (selected) onSwitchUser(selected);
                    }}
                    className="appearance-none bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium text-[11px] sm:text-sm pl-2 sm:pl-3 pr-6 sm:pr-8 py-1.5 sm:py-2 rounded-xl border border-slate-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors max-w-[110px] sm:max-w-none"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role.toUpperCase()}
                        {u.role === 'employee' && u.department
                          ? ` • ${String(u.department).toUpperCase()}`
                          : ''})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="h-4 w-4 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              )}

              {/* Log Out Button */}
              {onLogout && (
                <button
                  onClick={onLogout}
                  title="Sign Out / Return to Front Page"
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer ml-1"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
