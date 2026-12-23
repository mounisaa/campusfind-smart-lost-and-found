import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Loader2, ShieldAlert, Trash2, XCircle } from 'lucide-react';
import { AnimatedCounter } from './AnimatedCounter.tsx';
import { ItemMedia } from './ItemMedia.tsx';
import {
  CLAIM_STATUS_LABELS,
  formatRelativeTime,
  formatShortDate,
  ITEM_STATUS_LABELS,
} from '../lib/constants.ts';
import type {
  AdminOverviewDTO,
  ClaimDTO,
  ItemDTO,
  ProfileDTO,
  UserRole,
} from '../lib/types.ts';

interface AdminClaimWithNotes extends ClaimDTO {
  privateItemNotes?: string;
}

interface AdminDashboardViewProps {
  overview: AdminOverviewDTO | null;
  claims: AdminClaimWithNotes[];
  allItems: ItemDTO[];
  users: ProfileDTO[];
  isLoading: boolean;
  currentProfileId: number;
  onReviewClaim: (
    claimId: number,
    status: 'under_review' | 'approved' | 'rejected' | 'completed',
    adminNotes: string,
    collectionInstructions: string,
  ) => Promise<void>;
  onDeleteItem: (item: ItemDTO) => Promise<void>;
  onUpdateUserRole: (userId: number, role: UserRole) => Promise<void>;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  overview,
  claims,
  allItems,
  users,
  isLoading,
  currentProfileId,
  onReviewClaim,
  onDeleteItem,
  onUpdateUserRole,
}) => {
  const [tab, setTab] = useState<'analytics' | 'claims' | 'reports' | 'users' | 'audit'>('analytics');
  const [selectedClaim, setSelectedClaim] = useState<AdminClaimWithNotes | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [collectionInstructions, setCollectionInstructions] = useState(
    'Student Services Desk, Main Building Ground Floor (Mon–Fri, 9:00 AM – 5:00 PM). Bring your valid campus ID.',
  );
  const [submitting, setSubmitting] = useState(false);

  const openClaim = (c: AdminClaimWithNotes) => {
    setSelectedClaim(c);
    setAdminNotes(c.adminNotes || '');
    if (c.collectionInstructions) setCollectionInstructions(c.collectionInstructions);
  };

  const handleDecision = async (status: 'under_review' | 'approved' | 'rejected' | 'completed') => {
    if (!selectedClaim) return;
    setSubmitting(true);
    try {
      await onReviewClaim(selectedClaim.id, status, adminNotes, collectionInstructions);
      setSelectedClaim(null);
    } finally {
      setSubmitting(false);
    }
  };

  const cards = [
    { label: 'Total Lost Reports', value: overview?.totals.lostReports ?? 0 },
    { label: 'Total Found Reports', value: overview?.totals.foundReports ?? 0 },
    { label: 'Pending Claims', value: overview?.totals.pendingClaims ?? 0 },
    { label: 'Returned Items', value: overview?.totals.returnedItems ?? 0 },
    { label: 'Active Users', value: overview?.totals.activeUsers ?? 0 },
    { label: 'Potential Matches', value: overview?.totals.potentialMatches ?? 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Administrator Console
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Campus recovery analytics, claim verification, user roles, and audit trail.
          </p>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-x-auto w-full sm:w-fit">
        {([
          { id: 'analytics', label: 'Analytics' },
          { id: 'claims', label: `Claims (${claims.length})` },
          { id: 'reports', label: `Reports (${allItems.length})` },
          { id: 'users', label: `Users (${users.length})` },
          { id: 'audit', label: 'Audit Logs' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === t.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 6 Overview Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        {cards.map((c) => (
          <div key={c.label} className="p-4 sm:p-5">
            <p className="text-2xl font-display font-bold text-slate-900 dark:text-white">
              {isLoading && !overview ? '—' : <AnimatedCounter value={c.value} />}
            </p>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
              {c.label}
            </p>
          </div>
        ))}
      </div>

      {tab === 'analytics' && overview && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
              Monthly Report &amp; Recovery Trends
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={overview.monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="lost" name="Lost" stroke="#F43F5E" strokeWidth={2.2} />
                  <Line type="monotone" dataKey="found" name="Found" stroke="#4F46E5" strokeWidth={2.2} />
                  <Line type="monotone" dataKey="returned" name="Returned" stroke="#10B981" strokeWidth={2.2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
              Lost vs Found by Category
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview.categoryBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} stroke="#94a3b8" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="lost" name="Lost" fill="#7C3AED" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="found" name="Found" fill="#06B6D4" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-2 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
              Campus Location Distribution
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview.locationDistribution} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <YAxis dataKey="location" type="category" width={130} tick={{ fontSize: 12 }} stroke="#94a3b8" />
                  <Tooltip />
                  <Bar dataKey="count" name="Reports" fill="#4F46E5" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {tab === 'claims' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            {claims.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                No ownership claims have been submitted yet.
              </div>
            ) : (
              claims.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => openClaim(c)}
                  className={`w-full p-4 text-left flex items-center gap-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer ${
                    selectedClaim?.id === c.id ? 'bg-indigo-50/50 dark:bg-indigo-500/10' : ''
                  }`}
                >
                  <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0">
                    <ItemMedia
                      src={c.itemImageUrl}
                      alt={c.itemTitle ?? 'Item'}
                      category={c.itemCategory || 'Other'}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {c.itemTitle}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {c.claimantName} · {CLAIM_STATUS_LABELS[c.status] ?? c.status} ·{' '}
                      <span className="font-mono-nums">{formatShortDate(c.createdAt)}</span>
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 h-fit">
            {!selectedClaim ? (
              <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                Select a claim to inspect private evidence and record a decision.
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    Claim #{selectedClaim.id} · {CLAIM_STATUS_LABELS[selectedClaim.status]}
                  </p>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {selectedClaim.itemTitle}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Claimant: {selectedClaim.claimantName} ({selectedClaim.claimantEmail})
                  </p>
                </div>

                {selectedClaim.claimantId === currentProfileId && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>Self-review is blocked. Another administrator must verify your claim.</span>
                  </div>
                )}

                <div className="space-y-2.5 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                    <p className="font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Ownership Explanation
                    </p>
                    <p className="text-slate-800 dark:text-slate-100">{selectedClaim.ownershipExplanation}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                    <p className="font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Claimant Identifying Details
                    </p>
                    <p className="text-slate-800 dark:text-slate-100">{selectedClaim.identifyingDetails}</p>
                  </div>
                  {selectedClaim.privateItemNotes && (
                    <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/30">
                      <p className="font-semibold text-amber-800 dark:text-amber-300 mb-1">
                        Finder Private Notes (Compare Against Claim)
                      </p>
                      <p className="text-amber-900 dark:text-amber-200">{selectedClaim.privateItemNotes}</p>
                    </div>
                  )}
                  {selectedClaim.evidence && selectedClaim.evidence.length > 0 && (
                    <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 space-y-1">
                      <p className="font-semibold text-slate-600 dark:text-slate-300">Submitted Evidence</p>
                      {selectedClaim.evidence.map((ev) => (
                        <p key={ev.id} className="text-slate-800 dark:text-slate-200">
                          <span className="font-medium">{ev.label}:</span> {ev.content}
                        </p>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Admin Review Notes
                  </label>
                  <textarea
                    rows={2}
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Record reason for approval, rejection, or extra info needed..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Safe Collection Instructions (sent on Approve)
                  </label>
                  <input
                    type="text"
                    value={collectionInstructions}
                    onChange={(e) => setCollectionInstructions(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    type="button"
                    disabled={submitting || selectedClaim.claimantId === currentProfileId}
                    onClick={() => handleDecision('approved')}
                    className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={submitting || selectedClaim.claimantId === currentProfileId}
                    onClick={() => handleDecision('rejected')}
                    className="px-3 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-50 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={submitting || selectedClaim.claimantId === currentProfileId}
                    onClick={() => handleDecision('under_review')}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-50 cursor-pointer"
                  >
                    Request Info
                  </button>
                  <button
                    type="button"
                    disabled={submitting || selectedClaim.claimantId === currentProfileId}
                    onClick={() => handleDecision('completed')}
                    className="px-3 py-2 rounded-lg brand-gradient text-white text-xs font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-50 cursor-pointer"
                  >
                    {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Confirm Handover
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-semibold">Title</th>
                <th className="py-3 px-4 font-semibold">Type</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Location</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {allItems.map((item) => (
                <tr key={`${item.type}-${item.id}`}>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">{item.title}</td>
                  <td className="py-3 px-4 capitalize">{item.type}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{item.category}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{item.location}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                    {ITEM_STATUS_LABELS[item.status] ?? item.status}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item)}
                      aria-label={`Remove ${item.title}`}
                      className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'users' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-semibold">Name</th>
                <th className="py-3 px-4 font-semibold">Email</th>
                <th className="py-3 px-4 font-semibold">Department</th>
                <th className="py-3 px-4 font-semibold">ID</th>
                <th className="py-3 px-4 font-semibold">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">{u.fullName}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{u.email}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{u.department || '—'}</td>
                  <td className="py-3 px-4 font-mono-nums text-slate-600 dark:text-slate-400">{u.studentFacultyId || '—'}</td>
                  <td className="py-3 px-4">
                    <select
                      value={u.role}
                      onChange={(e) => onUpdateUserRole(u.id, e.target.value as UserRole)}
                      className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="student">Student</option>
                      <option value="faculty">Faculty</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'audit' && overview && (
        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
          {overview.auditLogs.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Audit trail entries will be recorded as users submit reports and claims.
            </div>
          ) : (
            overview.auditLogs.map((log) => (
              <div key={log.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-semibold text-slate-900 dark:text-white">{log.action.replaceAll('_', ' ')}</span>
                  <span className="text-slate-300 dark:text-slate-700 mx-1.5" aria-hidden="true">·</span>
                  <span className="text-slate-600 dark:text-slate-400">{log.actorEmail}</span>
                  <span className="text-slate-300 dark:text-slate-700 mx-1.5" aria-hidden="true">·</span>
                  <span className="text-slate-500">{log.entityType} #{log.entityId ?? '—'}</span>
                </div>
                <span className="font-mono-nums text-slate-400">
                  {formatRelativeTime(log.createdAt)}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
