import React from 'react';
import { AlertCircle, ArrowRight, Sparkles } from 'lucide-react';
import { ItemMedia } from './ItemMedia.tsx';
import { formatShortDate } from '../lib/constants.ts';
import type { ItemDTO, MatchDTO } from '../lib/types.ts';

interface MatchesViewProps {
  matches: MatchDTO[];
  isLoading: boolean;
  onOpenItem: (item: ItemDTO) => void;
}

const BREAKDOWN_LABELS: Array<{ key: keyof MatchDTO['breakdown']; label: string; max: number }> = [
  { key: 'category', label: 'Category', max: 20 },
  { key: 'title', label: 'Title', max: 20 },
  { key: 'description', label: 'Description', max: 20 },
  { key: 'location', label: 'Location', max: 15 },
  { key: 'color', label: 'Color', max: 10 },
  { key: 'brand', label: 'Brand', max: 10 },
  { key: 'date', label: 'Date', max: 5 },
];

export const MatchesView: React.FC<MatchesViewProps> = ({
  matches,
  isLoading,
  onOpenItem,
}) => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Potential Matches
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Automated 7-factor similarity pairings between active lost and found reports.
        </p>
      </div>

      <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-200/70 dark:border-indigo-500/30 flex items-start gap-2.5 text-xs text-indigo-800 dark:text-indigo-200">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          Similarity scores indicate attribute overlap only and are not proof of ownership. Administrators verify every ownership claim privately before item handover.
        </span>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-48 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
      ) : matches.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-14 text-center">
          <Sparkles className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
            No potential matches yet.
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Whenever a matching lost or found report is logged, it will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {matches.map((match) => (
            <div
              key={match.id}
              className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                    Potential Match Found
                  </p>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {match.foundItem.title}
                  </h2>
                </div>
                <div className="text-right">
                  <p className="font-mono-nums text-2xl font-bold text-slate-900 dark:text-white">
                    {match.score}%
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Similarity score</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { label: 'Lost Report', item: match.lostItem, tone: 'text-rose-700 dark:text-rose-400' },
                  { label: 'Found Report', item: match.foundItem, tone: 'text-emerald-700 dark:text-emerald-400' },
                ].map(({ label, item, tone }) => (
                  <div
                    key={label}
                    className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50"
                  >
                    <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0">
                      <ItemMedia src={item.imageUrl} alt={item.title} category={item.category} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`text-[11px] font-semibold ${tone}`}>{label}</p>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.location} · <span className="font-mono-nums">{formatShortDate(item.date)}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenItem(item)}
                      className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0 inline-flex items-center gap-1 cursor-pointer"
                    >
                      Open
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* 7-factor score breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-2">
                {BREAKDOWN_LABELS.map(({ key, label, max }) => {
                  const val = match.breakdown[key] ?? 0;
                  const pct = Math.min(100, Math.round((val / max) * 100));
                  return (
                    <div key={key}>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-slate-500 dark:text-slate-400">{label}</span>
                        <span className="font-mono-nums font-medium text-slate-800 dark:text-slate-200">
                          {val}/{max}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
