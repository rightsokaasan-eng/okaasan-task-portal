import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Header from './components/Header';
import StatsCards from './components/StatsCards';
import FilterBar from './components/FilterBar';
import TaskTable from './components/TaskTable';
import TaskModal from './components/TaskModal';
import ReminderModal from './components/ReminderModal';
import DeleteConfirmModal from './components/DeleteConfirmModal';
import ProjectDetailsModal from './components/ProjectDetailsModal';
import PasteDataModal from './components/PasteDataModal';
import ExcelDataView from './components/ExcelDataView';
import CompletedView from './components/CompletedView';
import SalesView from './components/SalesView';
import LandingPage from './components/LandingPage';
import AuthModal from './components/AuthModal';
import { Sparkles, Shield, User, AlertCircle, CheckCircle, Home } from 'lucide-react';

const API_BASE = '/api';

export default function App() {
  // Current user & authentication state (null means visitor is on Landing Page)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('taskflow_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [users, setUsers] = useState([]);

  // Auth Modal state
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('employee'); // 'admin' | 'employee' | 'signup'

  // Task & Stats data
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Filter & Search states
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [portalFilter, setPortalFilter] = useState('All');
  const [dueFrom, setDueFrom] = useState('');
  const [dueTo, setDueTo] = useState('');
  const [sortKey, setSortKey] = useState('created'); // 'created' | 'project' | 'due'
  const [sortDir, setSortDir] = useState('asc'); // 'asc' | 'desc'

  const handleSortChange = (key, dir) => {
    if (dir) {
      setSortKey(key);
      setSortDir(dir);
    } else if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);

  // Excel import & project details state
  const [isImporting, setIsImporting] = useState(false);
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [projectDetails, setProjectDetails] = useState(null); // { projectNo, tasks }
  const [viewMode, setViewMode] = useState('tasks'); // 'tasks' | 'excel' | 'completed'
  const [section, setSection] = useState('tender'); // 'tender' | 'sales'

  // Department-based section access: admin sees both, employee sees only their department
  const isAdminUser = currentUser?.role === 'admin';
  const userDept = currentUser?.department || 'tender';
  const allowedSections = isAdminUser
    ? ['tender', 'sales']
    : [userDept === 'sales' ? 'sales' : 'tender'];

  useEffect(() => {
    if (currentUser && !allowedSections.includes(section)) {
      setSection(allowedSections[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);
  const [excelRefreshKey, setExcelRefreshKey] = useState(0);

  // Notification / Reminder state
  const [notifications, setNotifications] = useState([]);
  const [unseenCount, setUnseenCount] = useState(0);

  // Toast feedback
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch all users from backend
  const fetchUsers = async () => {
    try {
      const res = await fetch(`${API_BASE}/users`);
      if (res.ok) {
        const data = await res.json();
        if (data.length > 0) setUsers(data);
      }
    } catch (err) {
      console.warn('Error fetching users:', err);
    }
  };

  // Fetch tasks with filters
  const fetchTasks = useCallback(async () => {
    if (!currentUser) return;
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'All') params.append('status', statusFilter);
      if (priorityFilter !== 'All') params.append('priority', priorityFilter);
      if (portalFilter !== 'All') params.append('portal', portalFilter);
      if (searchQuery.trim()) params.append('search', searchQuery.trim());

      const res = await fetch(`${API_BASE}/tasks?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      } else {
        showToast('Failed to load tasks', 'error');
      }
    } catch (err) {
      console.error('Error fetching tasks:', err);
      showToast('Network error loading tasks', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [currentUser, statusFilter, priorityFilter, portalFilter, searchQuery]);

  // Fetch stats
  const fetchStats = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch(`${API_BASE}/stats`);
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  // Fetch due date notifications for currentUser
  // User condition: If unseenCount > 0, auto-show popup modal!
  // Once seen, unseenCount becomes 0, and popup will not repeat.
  const fetchNotifications = useCallback(
    async (shouldAutoPopup = false) => {
      // Sales department employees don't get tender task reminders
      if (!currentUser?.id) return;
      if (currentUser?.role !== 'admin' && currentUser?.department === 'sales') {
        setNotifications([]);
        setUnseenCount(0);
        return;
      }
      try {
        const res = await fetch(`${API_BASE}/notifications?userId=${currentUser.id}`);
        if (res.ok) {
          const data = await res.json();
          setNotifications(data.notifications || []);
          setUnseenCount(data.unseenCount || 0);

          // If there are unseen reminders (tasks due in 2 days or 1 day),
          // automatically open the popup modal on load!
          if (shouldAutoPopup && data.unseenCount > 0) {
            setIsReminderModalOpen(true);
          }
        }
      } catch (err) {
        console.error('Error fetching notifications:', err);
      }
    },
    [currentUser]
  );

  // When currentUser changes: persist, refresh tasks, notifications & trigger auto popup check
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('taskflow_user', JSON.stringify(currentUser));
      fetchUsers();
      fetchStats();
      fetchNotifications(true);
    } else {
      localStorage.removeItem('taskflow_user');
    }
  }, [currentUser, fetchNotifications]);

  // Fetch tasks whenever filters change
  useEffect(() => {
    if (currentUser) {
      fetchTasks();
    }
  }, [currentUser, fetchTasks]);

  // Handle Login / Registration Success from AuthModal
  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    showToast(
      `Welcome ${user.name}! Signed in to ${
        user.role === 'admin' ? '🛡️ Admin' : '👤 Employee'
      } Panel.`
    );
  };

  // Handle Logout
  const handleCredentialsUpdated = (user) => {
    setCurrentUser(user);
    showToast(`Login updated. Next time sign in as ${user.username}.`);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('taskflow_user');
    showToast('Signed out successfully. Returning to front page.');
  };

  // Handle switching user from header dropdown
  const handleSwitchUser = (user) => {
    // Admin switching accounts keeps admin access on the new session
    const nextUser = currentUser?.role === 'admin' ? { ...user, role: 'admin' } : user;
    setCurrentUser(nextUser);
    showToast(`Switched active session to ${user.name} (Admin access retained)`);
  };

  // Unique portals for filter dropdown
  const availablePortals = useMemo(() => {
    const set = new Set();
    tasks.forEach((t) => {
      if (t.portal) set.add(t.portal);
    });
    return Array.from(set).sort();
  }, [tasks]);

  // Exact project-number matches for the current search (summary shortcut)
  const exactProjectMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return [
      ...new Set(
        tasks
          .filter((t) => String(t.project_no).toLowerCase() === q)
          .map((t) => t.project_no)
      )
    ];
  }, [tasks, searchQuery]);

  // Add / Edit task handler
  const handleSaveTask = async (taskData) => {
    try {
      if (editingTask) {
        // Update task
        const res = await fetch(`${API_BASE}/tasks/${editingTask.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(taskData)
        });

        if (res.ok) {
          showToast(`Task ${taskData.project_no} updated successfully!`);
          setIsTaskModalOpen(false);
          setEditingTask(null);
          fetchTasks();
          fetchStats();
          fetchNotifications(false);
        } else {
          const err = await res.json();
          showToast(err.error || 'Failed to update task', 'error');
        }
      } else {
        // Create new task (Both Admin and Employee can create!)
        const res = await fetch(`${API_BASE}/tasks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(taskData)
        });

        if (res.ok) {
          showToast(`Task ${taskData.project_no} created successfully!`);
          setIsTaskModalOpen(false);
          fetchTasks();
          fetchStats();
          fetchNotifications(false);
        } else {
          const err = await res.json();
          showToast(err.error || 'Failed to create task', 'error');
        }
      }
    } catch (err) {
      console.error('Error saving task:', err);
      showToast('Error saving task', 'error');
    }
  };

  // Quick status change from table dropdown
  const handleQuickStatusChange = async (taskId, newStatus) => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });

      if (res.ok) {
        showToast(`Status updated to ${newStatus}`);
        fetchTasks();
        fetchStats();
        fetchNotifications(false);
      } else {
        showToast('Failed to update status', 'error');
      }
    } catch (err) {
      showToast('Error updating status', 'error');
    }
  };

  // Quick priority change from table dropdown (per-task, no side effects)
  const handleQuickPriorityChange = async (taskId, newPriority) => {
    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priority: newPriority })
      });

      if (res.ok) {
        showToast(`Priority updated to ${newPriority}`);
        fetchTasks();
        fetchStats();
      } else {
        showToast('Failed to update priority', 'error');
      }
    } catch (err) {
      showToast('Error updating priority', 'error');
    }
  };

  // Delete task handler (ADMIN ONLY)
  // Employee cannot delete tasks: "empolye sirf task add kra but dlte na krain aur admin task dlte and add dono kr skta hai"
  const handleDeleteTask = async (taskId) => {
    if (currentUser?.role !== 'admin') {
      showToast('Permission Denied: Only Admin can delete tasks!', 'error');
      setIsDeleteModalOpen(false);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/tasks/${taskId}`, {
        method: 'DELETE',
        headers: {
          'x-user-role': currentUser.role
        }
      });

      if (res.ok) {
        showToast('Task deleted successfully by Admin!');
        setIsDeleteModalOpen(false);
        setTaskToDelete(null);
        fetchTasks();
        fetchStats();
        fetchNotifications(false);
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to delete task', 'error');
      }
    } catch (err) {
      console.error('Error deleting task:', err);
      showToast('Error deleting task', 'error');
    }
  };

  // Excel Import handler (Admin only - backend enforces too)
  const handleImportExcel = async (file) => {
    setIsImporting(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`${API_BASE}/tasks/import`, {
        method: 'POST',
        headers: { 'x-user-role': currentUser.role },
        body: formData
      });
      const data = await res.json();

      if (res.ok) {
        showToast(data.message || `Imported ${data.imported} task(s)`);
        fetchTasks();
        fetchStats();
        setExcelRefreshKey((k) => k + 1);
      } else {
        showToast(data.error || 'Excel import failed', 'error');
      }
    } catch (err) {
      console.error('Import error:', err);
      showToast('Network error during Excel import', 'error');
    } finally {
      setIsImporting(false);
    }
  };

  // View all details for a specific project number
  const handleViewProject = async (projectNo) => {
    try {
      const res = await fetch(`${API_BASE}/tasks?search=${encodeURIComponent(projectNo)}`);
      if (res.ok) {
        const data = await res.json();
        const matched = data.filter(
          (t) => String(t.project_no).toLowerCase() === String(projectNo).toLowerCase()
        );
        setProjectDetails({ projectNo, tasks: matched });
      }
    } catch (err) {
      console.error('Error loading project details:', err);
      showToast('Failed to load project details', 'error');
    }
  };

  // Mark notification(s) as seen
  // "agr hmne ek baar popup dekh liiya toh hr baar website open krne mai vo repeat mai na dikhe like count ht jye agr seen ho gya toh"
  const handleMarkSeen = async (notificationKeys) => {
    if (!currentUser?.id || !notificationKeys.length) return;
    try {
      const res = await fetch(`${API_BASE}/notifications/mark-seen`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          notificationKeys
        })
      });

      if (res.ok) {
        showToast('Reminders marked as seen');
        fetchNotifications(false);
      }
    } catch (err) {
      console.error('Error marking seen:', err);
    }
  };

  // Reset seen history (for testing reminders again)
  const handleResetSeen = async () => {
    try {
      const res = await fetch(`${API_BASE}/notifications/reset-seen`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id })
      });
      if (res.ok) {
        showToast('Notification seen history reset! Reloading alerts...');
        fetchNotifications(false);
      }
    } catch (err) {
      console.error('Error resetting notifications:', err);
    }
  };

  // If user is not logged in: Show the Attractive Animated Front Page!
  if (!currentUser) {
    return (
      <>
        {/* Toast Notification Banner */}
        {toast && (
          <div className="fixed top-4 left-4 right-4 sm:left-auto sm:right-5 sm:top-5 z-50 animate-in slide-in-from-top-3 duration-200">
            <div
              className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl text-sm font-semibold border ${
                toast.type === 'error'
                  ? 'bg-rose-950 text-rose-200 border-rose-800'
                  : 'bg-emerald-950 text-emerald-200 border-emerald-800'
              }`}
            >
              {toast.type === 'error' ? (
                <AlertCircle className="h-5 w-5 text-rose-400 shrink-0" />
              ) : (
                <CheckCircle className="h-5 w-5 text-emerald-400 shrink-0" />
              )}
              <span>{toast.message}</span>
            </div>
          </div>
        )}

        <LandingPage onLoginSuccess={handleLoginSuccess} />
      </>
    );
  }

  // If user IS logged in: Show Full Project TaskFlow Dashboard!
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Toast Notification Banner */}
      {toast && (
        <div className="fixed top-4 left-4 right-4 sm:left-auto sm:right-5 sm:top-5 z-50 animate-in slide-in-from-top-3 duration-200">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl text-sm font-semibold border ${
              toast.type === 'error'
                ? 'bg-rose-50 text-rose-800 border-rose-200'
                : 'bg-emerald-50 text-emerald-800 border-emerald-200'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Main Header with Logout */}
      <Header
        currentUser={currentUser}
        users={users}
        onSwitchUser={handleSwitchUser}
        unseenCount={unseenCount}
        onOpenReminderModal={() => setIsReminderModalOpen(true)}
        onLogout={handleLogout}
        onCredentialsUpdated={handleCredentialsUpdated}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-4 lg:px-6 py-2 sm:py-3">
        {/* Quick Role & Permission Indicator Banner */}
        <div className="mb-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 p-2.5 rounded-2xl border border-indigo-100">
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-xl ${
                currentUser?.role === 'admin'
                  ? 'bg-purple-600 text-white'
                  : 'bg-indigo-600 text-white'
              }`}
            >
              {currentUser?.role === 'admin' ? (
                <Shield className="h-5 w-5" />
              ) : (
                <User className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Active Session: {currentUser?.name} (
                <span className="capitalize">{currentUser?.role}</span>)
              </h2>
              <p className="text-xs text-slate-600">
                {currentUser?.role === 'admin'
                  ? 'Admin Privileges: Can Add tasks, update status, and permanently Delete tasks.'
                  : 'Employee Privileges: Can Add tasks and update status. Task deletion is disabled.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
            >
              <Home className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Back to Front Page</span>
              <span className="sm:hidden">Home</span>
            </button>

            {unseenCount > 0 && (
              <button
                onClick={() => setIsReminderModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition-all animate-pulse cursor-pointer"
              >
                <span className="hidden sm:inline">⏰ {unseenCount} Due Reminders! View Alerts</span>
                <span className="sm:hidden">⏰ {unseenCount} Alerts</span>
              </button>
            )}
          </div>
        </div>

        {/* Section Switcher: Tender vs Sales (hidden if only one allowed) */}
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {allowedSections.length > 1 && (
          <div className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-xs">
            {allowedSections.map((s) => (
              <button
                key={s}
                onClick={() => setSection(s)}
                className={`px-5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer capitalize ${
                  section === s
                    ? s === 'sales'
                      ? 'bg-violet-600 text-white shadow-sm'
                      : 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          )}

          {section === 'tender' && (
            <div className="inline-flex items-center bg-slate-50 border border-slate-200 rounded-xl p-1 ml-auto">
              <button
                onClick={() => setViewMode('tasks')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'tasks'
                    ? 'bg-white text-indigo-700 shadow-xs border border-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Tasks
              </button>
              <button
                onClick={() => setViewMode('excel')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'excel'
                    ? 'bg-white text-emerald-700 shadow-xs border border-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Excel Data
              </button>
              <button
                onClick={() => setViewMode('completed')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'completed'
                    ? 'bg-white text-emerald-700 shadow-xs border border-slate-200'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Completed
              </button>
            </div>
          )}
        </div>

        {section === 'sales' ? (
          <SalesView currentUser={currentUser} />
        ) : viewMode === 'completed' ? (
          <CompletedView currentUser={currentUser} refreshKey={excelRefreshKey} />
        ) : viewMode === 'excel' ? (
          <ExcelDataView currentUser={currentUser} refreshKey={excelRefreshKey} />
        ) : (
          <>
        {/* Dashboard Metrics / Summary Cards */}
        <StatsCards
          stats={stats}
          onFilterStatus={(status) => setStatusFilter(status)}
        />

        {/* Filter & Action Controls */}
        <FilterBar
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
          priorityFilter={priorityFilter}
          onPriorityChange={setPriorityFilter}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          portalFilter={portalFilter}
          onPortalChange={setPortalFilter}
          dueFrom={dueFrom}
          dueTo={dueTo}
          onDueFromChange={setDueFrom}
          onDueToChange={setDueTo}
          availablePortals={availablePortals}
          onOpenAddModal={() => {
            setEditingTask(null);
            setIsTaskModalOpen(true);
          }}
          onImportExcel={handleImportExcel}
          onOpenPasteModal={() => setIsPasteModalOpen(true)}
          isImporting={isImporting}
          currentUser={currentUser}
        />

        {/* Project Summary Shortcut: exact project no. search */}
        {exactProjectMatches.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2 p-3 bg-indigo-50 border border-indigo-200 rounded-2xl">
            <span className="text-xs font-semibold text-indigo-800">
              Project {exactProjectMatches[0]} matched — view full summary:
            </span>
            {exactProjectMatches.map((pno) => (
              <button
                key={pno}
                onClick={() => handleViewProject(pno)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
              >
                <span className="font-mono">{pno}</span>
                <span>View Summary</span>
              </button>
            ))}
          </div>
        )}

        {/* Project Task Table */}
        <TaskTable
          tasks={tasks
            .filter((t) => {
              const due = String(t.due_date || '').slice(0, 10);
              if (dueFrom && due < dueFrom) return false;
              if (dueTo && due > dueTo) return false;
              return true;
            })
            .sort((a, b) => {
              const va = sortKey === 'project'
                ? String(a.project_no || '')
                : sortKey === 'created'
                  ? String(a.createdAt || '')
                  : String(a.due_date || '9999-12-31');
              const vb = sortKey === 'project'
                ? String(b.project_no || '')
                : sortKey === 'created'
                  ? String(b.createdAt || '')
                  : String(b.due_date || '9999-12-31');
              const cmp = va.localeCompare(vb);
              return sortDir === 'desc' ? -cmp : cmp;
            })}
          currentUser={currentUser}
          onEditTask={(task) => {
            setEditingTask(task);
            setIsTaskModalOpen(true);
          }}
          onDeleteTask={(task) => {
            if (currentUser?.role !== 'admin') {
              showToast('Employee cannot delete tasks! Admin only.', 'error');
              return;
            }
            setTaskToDelete(task);
            setIsDeleteModalOpen(true);
          }}
          onQuickStatusChange={handleQuickStatusChange}
          onTaskPriorityChange={handleQuickPriorityChange}
          onViewProject={handleViewProject}
          isLoading={isLoading}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          priorityFilter={priorityFilter}
          onPriorityFilterChange={setPriorityFilter}
          portalFilter={portalFilter}
          onPortalFilterChange={setPortalFilter}
          availablePortals={availablePortals}
          dueFrom={dueFrom}
          dueTo={dueTo}
          onDueFromChange={setDueFrom}
          onDueToChange={setDueTo}
          sortKey={sortKey}
          sortDir={sortDir}
          onSortChange={handleSortChange}
        />
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-500 bg-white">
        <p>
          © 2026 OKAASAN. All rights reserved.
        </p>
      </footer>

      {/* Modals */}
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => {
          setIsTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSubmit={handleSaveTask}
        initialData={editingTask}
        currentUser={currentUser}
      />

      <ReminderModal
        isOpen={isReminderModalOpen}
        onClose={() => setIsReminderModalOpen(false)}
        notifications={notifications}
        unseenCount={unseenCount}
        onMarkSeen={handleMarkSeen}
        onResetSeen={handleResetSeen}
        currentUser={currentUser}
      />

      <DeleteConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setTaskToDelete(null);
        }}
        onConfirm={handleDeleteTask}
        task={taskToDelete}
      />

      <ProjectDetailsModal
        isOpen={!!projectDetails}
        onClose={() => setProjectDetails(null)}
        projectDetails={projectDetails}
      />

      <PasteDataModal
        isOpen={isPasteModalOpen}
        onClose={() => setIsPasteModalOpen(false)}
        onSubmit={handleImportExcel}
        isImporting={isImporting}
      />
    </div>
  );
}
