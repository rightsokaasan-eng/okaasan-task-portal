// Helper utility functions for formatting and calculations

export const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  } catch {
    return dateStr;
  }
};

export const getDaysRemaining = (dueDateStr) => {
  if (!dueDateStr) return null;
  const [year, month, day] = dueDateStr.split('-').map(Number);
  const dueDate = new Date(year, month - 1, day);
  dueDate.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffTime = dueDate.getTime() - today.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
};

export const getPriorityBadge = (priority) => {
  switch (priority) {
    case 'Urgent':
      return {
        bg: 'bg-rose-100 text-rose-700 border-rose-200',
        dot: 'bg-rose-500'
      };
    case 'High':
      return {
        bg: 'bg-amber-100 text-amber-700 border-amber-200',
        dot: 'bg-amber-500'
      };
    case 'Medium':
      return {
        bg: 'bg-blue-100 text-blue-700 border-blue-200',
        dot: 'bg-blue-500'
      };
    case 'Low':
    default:
      return {
        bg: 'bg-emerald-100 text-emerald-700 border-emerald-200',
        dot: 'bg-emerald-500'
      };
  }
};

export const getStatusBadge = (status) => {
  switch (status) {
    case 'Completed':
      return {
        bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        badgeBg: 'bg-emerald-600',
        text: 'Completed'
      };
    case 'In Progress':
      return {
        bg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        badgeBg: 'bg-indigo-600',
        text: 'In Progress'
      };
    case 'Pending':
    default:
      return {
        bg: 'bg-amber-50 text-amber-700 border-amber-200',
        badgeBg: 'bg-amber-500',
        text: 'Pending'
      };
    case 'Irrelevant':
      return {
        bg: 'bg-slate-100 text-slate-500 border-slate-200',
        badgeBg: 'bg-slate-400',
        text: 'Irrelevant'
      };
    case 'Missed':
      return {
        bg: 'bg-rose-100 text-rose-800 border-rose-300',
        badgeBg: 'bg-rose-600',
        text: 'Missed'
      };
  }
};
