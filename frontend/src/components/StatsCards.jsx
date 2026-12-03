import React from 'react';
import {
  FolderKanban,
  Clock,
  PlayCircle,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon
} from 'lucide-react';

export default function StatsCards({ stats, onFilterStatus }) {
  const total = stats?.total ?? 0;
  const pct = (n) => (total > 0 ? Math.round((n / total) * 100) : 0);

  const cards = [
    {
      title: 'Total Projects',
      count: total,
      icon: FolderKanban,
      gradient: 'from-slate-600 to-slate-800',
      soft: 'from-slate-50 to-white',
      ring: 'bg-slate-500',
      text: 'text-slate-700',
      chip: 'bg-slate-100 text-slate-700',
      filter: 'All'
    },
    {
      title: 'Pending',
      count: stats?.pending ?? 0,
      icon: Clock,
      gradient: 'from-amber-500 to-orange-500',
      soft: 'from-amber-50 to-white',
      ring: 'bg-amber-500',
      text: 'text-amber-700',
      chip: 'bg-amber-100 text-amber-700',
      filter: 'Pending'
    },
    {
      title: 'In Progress',
      count: stats?.inProgress ?? 0,
      icon: PlayCircle,
      gradient: 'from-indigo-500 to-violet-500',
      soft: 'from-indigo-50 to-white',
      ring: 'bg-indigo-500',
      text: 'text-indigo-700',
      chip: 'bg-indigo-100 text-indigo-700',
      filter: 'In Progress'
    },
    {
      title: 'Completed',
      count: stats?.completed ?? 0,
      icon: CheckCircle2,
      gradient: 'from-emerald-500 to-teal-500',
      soft: 'from-emerald-50 to-white',
      ring: 'bg-emerald-500',
      text: 'text-emerald-700',
      chip: 'bg-emerald-100 text-emerald-700',
      filter: 'Completed'
    },
    {
      title: 'Due Soon',
      count: stats?.dueSoon ?? 0,
      icon: AlertTriangle,
      gradient: 'from-orange-500 to-amber-500',
      soft: 'from-orange-50 to-white',
      ring: 'bg-orange-500',
      text: 'text-orange-700',
      chip: 'bg-orange-100 text-orange-700',
      filter: null
    },
    {
      title: 'Overdue',
      count: stats?.overdue ?? 0,
      icon: AlertOctagon,
      gradient: 'from-rose-500 to-red-500',
      soft: 'from-rose-50 to-white',
      ring: 'bg-rose-500',
      text: 'text-rose-700',
      chip: 'bg-rose-100 text-rose-700',
      filter: null
    }
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5 sm:gap-2 mb-3">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        const share = card.filter === 'All' ? 100 : pct(card.count);
        return (
          <div
            key={idx}
            onClick={() => card.filter && onFilterStatus(card.filter)}
            className={`relative overflow-hidden bg-gradient-to-br ${card.soft} border border-slate-200/70 rounded-2xl p-2.5 shadow-xs transition-all duration-200 ${
              card.filter ? 'cursor-pointer hover:shadow-md hover:-translate-y-0.5' : ''
            }`}
          >
            {/* Accent bar */}
            <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.gradient}`} />

            <div className="flex items-start justify-between mt-1">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  {card.title}
                </p>
                <p className={`text-2xl font-black ${card.text} tracking-tight leading-tight`}>
                  {card.count}
                </p>
              </div>
              <div className={`p-2 rounded-xl ${card.chip} shadow-xs`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>

            {/* Progress share bar */}
            <div className="mt-2.5">
              <div className="flex items-center justify-between text-[9px] font-bold text-slate-400 mb-1">
                <span>{card.filter === 'All' ? 'ALL DATA' : `${share}% OF TOTAL`}</span>
              </div>
              <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${card.gradient} transition-all duration-500`}
                  style={{ width: `${Math.min(100, share)}%` }}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
