import React, { useState } from 'react';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Loader2,
  Send,
  Trash2,
} from 'lucide-react';
import { ItemMedia } from './ItemMedia.tsx';
import {
  CLAIM_STATUS_LABELS,
  DEPARTMENTS,
  formatRelativeTime,
  formatShortDate,
  ITEM_STATUS_LABELS,
} from '../lib/constants.ts';
import type {
  AppView,
  ClaimDTO,
  ItemDTO,
  NotificationDTO,
  ProfileDTO,
} from '../lib/types.ts';

// ---------- My Reports ----------

interface MyReportsViewProps {
  lostItems: ItemDTO[];
  foundItems: ItemDTO[];
  isLoading: boolean;
  onOpenItem: (item: ItemDTO) => void;
  onDeleteItem: (item: ItemDTO) => Promise<void>;
  onPublishDraft: (id: number) => Promise<void>;
  onNavigate: (view: AppView) => void;
}

export const MyReportsView: React.FC<MyReportsViewProps> = ({
  lostItems,
  foundItems,
  isLoading,
  onOpenItem,
  onDeleteItem,
  onPublishDraft,
  onNavigate,
}) => {
  const [tab, setTab] = useState<'lost' | 'found'>('lost');
  const [busyId, setBusyId] = useState<string | null>(null);
  const items = tab === 'lost' ? lostItems : foundItems;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            My Reports
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Manage your submitted lost reports, saved drafts, and found item listings.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 w-fit">
          <button
            type="button"
            onClick={() => setTab('lost')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'lost'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Lost Reports ({lostItems.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('found')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'found'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Found Reports ({foundItems.length})
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="p-14 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
          <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
            No {tab} reports yet.
          </p>
          <button
            type="button"
            onClick={() => onNavigate(tab === 'lost' ? 'report-lost' : 'report-found')}
            className="mt-4 brand-gradient text-white text-xs font-semibold px-5 py-2.5 rounded-xl cursor-pointer"
          >
            Report {tab === 'lost' ? 'Lost' : 'Found'} Item
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          {items.map((item) => {
            const key = `${item.type}-${item.id}`;
            return (
              <div
                key={key}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                  <ItemMedia src={item.imageUrl} alt={item.title} category={item.category} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                    <span className="text-indigo-600 dark:text-indigo-400">
                      {ITEM_STATUS_LABELS[item.status] ?? item.status}
                    </span>
                    <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                    <span className="text-slate-500 dark:text-slate-400">{item.category}</span>
                    <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                    <span className="font-mono-nums text-slate-500 dark:text-slate-400">
                      {formatShortDate(item.date)}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mt-0.5 truncate">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {item.location}{item.locationDetails ? ` · ${item.locationDetails}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {item.type === 'lost' && item.status === 'draft' && (
                    <button
                      type="button"
                      disabled={busyId === key}
                      onClick={async () => {
                        setBusyId(key);
                        try {
                          await onPublishDraft(item.id);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg brand-gradient text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Publish
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenItem(item)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-400 cursor-pointer"
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    disabled={busyId === key}
                    aria-label={`Delete ${item.title}`}
                    onClick={async () => {
                      setBusyId(key);
                      try {
                        await onDeleteItem(item);
                      } finally {
                        setBusyId(null);
                      }
                    }}
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ---------- My Claims ----------

interface MyClaimsViewProps {
  claims: ClaimDTO[];
  isLoading: boolean;
  onNavigate: (view: AppView) => void;
}

export const MyClaimsView: React.FC<MyClaimsViewProps> = ({
  claims,
  isLoading,
  onNavigate,
}) => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          My Claims
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Track ownership verification status and safe campus collection instructions.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : claims.length === 0 ? (
        <div className="p-14 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
          <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
            No ownership claims submitted yet.
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Browse found items or check potential matches to claim a belonging.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="mt-4 brand-gradient text-white text-xs font-semibold px-5 py-2.5 rounded-xl cursor-pointer"
          >
            Browse Found Items
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {claims.map((claim) => {
            const statusTone =
              claim.status === 'completed' || claim.status === 'approved'
                ? 'text-emerald-700 dark:text-emerald-400'
                : claim.status === 'rejected'
                  ? 'text-rose-700 dark:text-rose-400'
                  : 'text-amber-700 dark:text-amber-400';

            return (
              <div
                key={claim.id}
                className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0">
                      <ItemMedia
                        src={claim.itemImageUrl}
                        alt={claim.itemTitle ?? 'Claimed item'}
                        category={claim.itemCategory || 'Other'}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-xs font-semibold ${statusTone}`}>
                        {CLAIM_STATUS_LABELS[claim.status] ?? claim.status}
                        <span className="text-slate-300 dark:text-slate-700 mx-1.5" aria-hidden="true">·</span>
                        <span className="font-mono-nums text-slate-500 dark:text-slate-400 font-normal">
                          Claim #{claim.id}
                        </span>
                      </p>
                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                        {claim.itemTitle}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Submitted {formatShortDate(claim.createdAt)}
                        {claim.itemLocation ? ` · ${claim.itemLocation}` : ''}
                      </p>
                    </div>
                  </div>
                </div>

                {claim.status === 'completed' && (
                  <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex items-center gap-3 text-sm font-semibold text-emerald-800 dark:text-emerald-200">
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span>Successfully Reunited! Handover confirmed on {formatShortDate(claim.completedAt)}.</span>
                  </div>
                )}

                {claim.status === 'approved' && claim.collectionInstructions && (
                  <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 text-xs text-indigo-900 dark:text-indigo-200">
                    <p className="font-semibold mb-1">Safe Collection Instructions</p>
                    <p>{claim.collectionInstructions}</p>
                  </div>
                )}

                {claim.adminNotes && (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-700 dark:text-slate-300">
                    <span className="font-semibold">Reviewer note: </span>
                    {claim.adminNotes}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ---------- Notifications ----------

interface NotificationsViewProps {
  notifications: NotificationDTO[];
  isLoading: boolean;
  onMarkRead: (id: number) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  onNavigate: (view: AppView) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  notifications,
  isLoading,
  onMarkRead,
  onMarkAllRead,
  onNavigate,
}) => {
  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Real-time updates for potential matches, claims, and item handovers.
          </p>
        </div>
        {unread > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 hover:border-indigo-400 cursor-pointer"
          >
            <CheckCheck className="w-4 h-4" />
            Mark all as read
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="p-14 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center">
          <Bell className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
            You&apos;re all caught up.
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Notifications for matches and claim decisions will show up here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-5 flex items-start justify-between gap-4 transition-colors ${
                n.isRead ? '' : 'bg-indigo-50/40 dark:bg-indigo-500/5'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className={`font-semibold ${
                      n.isRead
                        ? 'text-slate-600 dark:text-slate-400'
                        : 'text-indigo-700 dark:text-indigo-400'
                    }`}
                  >
                    {n.title}
                  </span>
                  <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                  <span className="font-mono-nums text-slate-400">
                    {formatRelativeTime(n.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">{n.message}</p>
                <div className="mt-2.5 flex items-center gap-4 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      if (!n.isRead) void onMarkRead(n.id);
                      onNavigate((n.linkTab as AppView) || 'dashboard');
                    }}
                    className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Open
                  </button>
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(n.id)}
                      className="text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                    >
                      Mark as read
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ---------- Profile & Settings ----------

interface ProfileSettingsViewProps {
  profile: ProfileDTO;
  mode: 'profile' | 'settings';
  isDark: boolean;
  onToggleTheme: () => void;
  onSaveProfile: (payload: Partial<ProfileDTO>) => Promise<void>;
}

export const ProfileSettingsView: React.FC<ProfileSettingsViewProps> = ({
  profile,
  mode,
  isDark,
  onToggleTheme,
  onSaveProfile,
}) => {
  const [fullName, setFullName] = useState(profile.fullName);
  const [studentFacultyId, setStudentFacultyId] = useState(profile.studentFacultyId);
  const [department, setDepartment] = useState(profile.department || DEPARTMENTS[0]);
  const [notifyMatches, setNotifyMatches] = useState(profile.notifyMatches);
  const [notifyClaims, setNotifyClaims] = useState(profile.notifyClaims);
  const [notifyStatus, setNotifyStatus] = useState(profile.notifyStatus);
  const [saving, setSaving] = useState(false);

  const initials = (profile.fullName || 'CF')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile({
        fullName: fullName.trim(),
        studentFacultyId: studentFacultyId.trim(),
        department,
        notifyMatches,
        notifyClaims,
        notifyStatus,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          {mode === 'profile' ? 'User Profile' : 'Settings & Preferences'}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {mode === 'profile'
            ? 'Manage your verified campus identity details.'
            : 'Control appearance and notification delivery preferences.'}
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-6"
      >
        <div className="flex items-center gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.fullName}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl brand-gradient text-white font-display font-bold text-xl flex items-center justify-center">
              {initials}
            </div>
          )}
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {profile.fullName}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {profile.email} · <span className="capitalize">{profile.role}</span> · Joined{' '}
              <span className="font-mono-nums">{formatShortDate(profile.createdAt)}</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Student / Faculty ID
            </label>
            <input
              type="text"
              value={studentFacultyId}
              onChange={(e) => setStudentFacultyId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-nums text-slate-900 dark:text-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Department
            </label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Notification Preferences
          </h3>
          {[
            { label: 'Potential match alerts', value: notifyMatches, set: setNotifyMatches },
            { label: 'Ownership claim updates', value: notifyClaims, set: setNotifyClaims },
            { label: 'Report status changes', value: notifyStatus, set: setNotifyStatus },
          ].map((pref) => (
            <label key={pref.label} className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
              <span>{pref.label}</span>
              <input
                type="checkbox"
                checked={pref.value}
                onChange={(e) => pref.set(e.target.checked)}
                className="w-4 h-4 accent-indigo-600 rounded"
              />
            </label>
          ))}
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-white">Appearance</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Current theme: {isDark ? 'Dark mode' : 'Light mode'}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            Switch to {isDark ? 'Light' : 'Dark'}
          </button>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="brand-gradient text-white text-sm font-semibold px-6 py-2.5 rounded-xl inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
};
