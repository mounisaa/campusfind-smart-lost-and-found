import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FilePlus2,
  PackageCheck,
  Search,
  Sparkles,
} from 'lucide-react';
import { AnimatedCounter } from './AnimatedCounter.tsx';
import { ItemMedia } from './ItemMedia.tsx';
import { formatRelativeTime, ITEM_STATUS_LABELS } from '../lib/constants.ts';
import type { AppView, DashboardSummaryDTO, ItemDTO, ProfileDTO } from '../lib/types.ts';

interface DashboardHomeViewProps {
  profile: ProfileDTO;
  summary: DashboardSummaryDTO | null;
  isLoading: boolean;
  onNavigate: (view: AppView) => void;
  onOpenItem: (item: ItemDTO) => void;
}

export const DashboardHomeView: React.FC<DashboardHomeViewProps> = ({
  profile,
  summary,
  isLoading,
  onNavigate,
  onOpenItem,
}) => {
  const firstName = profile.fullName.split(' ')[0] || profile.fullName;

  const stats = [
    { label: 'My Lost Reports', value: summary?.myLostCount ?? 0, sub: 'Submitted by you' },
    { label: 'My Found Reports', value: summary?.myFoundCount ?? 0, sub: 'Helping campus peers' },
    { label: 'Potential Matches', value: summary?.potentialMatchesCount ?? 0, sub: 'Active score pairings' },
    { label: 'Successfully Recovered', value: summary?.recoveredCount ?? 0, sub: 'Completed reunions' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {firstName}!
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Let&apos;s help you find what matters.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('report-lost')}
            className="brand-gradient text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl whitespace-nowrap cursor-pointer"
          >
            Report Lost Item
          </button>
          <button
            type="button"
            onClick={() => onNavigate('report-found')}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl whitespace-nowrap hover:border-indigo-300 cursor-pointer"
          >
            Report Found Item
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        {stats.map((s, idx) => (
          <div
            key={s.label}
            className={`p-5 sm:p-6 ${idx % 2 === 1 ? 'border-l border-slate-200 dark:border-slate-800 lg:border-l-0' : ''}`}
          >
            <p className="text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight">
              {isLoading && !summary ? '—' : <AnimatedCounter value={s.value} />}
            </p>
            <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">
              {s.label}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Report Lost Item', sub: 'Multi-step wizard', icon: FilePlus2, target: 'report-lost' as AppView },
          { label: 'Report Found Item', sub: 'Protect private notes', icon: PackageCheck, target: 'report-found' as AppView },
          { label: 'Browse Items', sub: 'Search by location', icon: Search, target: 'browse' as AppView },
          { label: 'View My Claims', sub: 'Track verification', icon: CheckCircle2, target: 'my-claims' as AppView },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              type="button"
              onClick={() => onNavigate(action.target)}
              className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500/60 transition-colors text-left flex items-start gap-3 cursor-pointer"
            >
              <Icon className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {action.label}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {action.sub}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Potential Match Alerts */}
        <div className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Match Alerts
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('matches')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              See all
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {!summary || summary.matches.length === 0 ? (
            <div className="py-10 text-center">
              <Sparkles className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto mb-2.5" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No active matches yet.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Submit a lost or found item report to trigger automatic smart matching.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {summary.matches.slice(0, 4).map((m) => (
                <div
                  key={m.id}
                  className="py-3.5 flex items-center gap-3.5"
                >
                  <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0">
                    <ItemMedia
                      src={m.foundItem.imageUrl}
                      alt={m.foundItem.title}
                      category={m.foundItem.category}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {m.foundItem.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {m.foundItem.location} · <span className="font-mono-nums font-semibold text-indigo-600 dark:text-indigo-400">{m.score}% match</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenItem(m.foundItem)}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0 cursor-pointer"
                  >
                    Inspect
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* My Recent Activity */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Recent Activity
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('my-reports')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              My Reports
            </button>
          </div>

          {!summary || summary.recentActivity.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Your activity will appear here.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Start by reporting an item or browsing campus finds.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {summary.recentActivity.map((act) => (
                <div key={act.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {act.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {act.subtitle} · {ITEM_STATUS_LABELS[act.status] ?? act.status}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono-nums text-slate-400 whitespace-nowrap shrink-0">
                    {formatRelativeTime(act.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
