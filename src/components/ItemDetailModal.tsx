import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  CheckCircle2,
  Loader2,
  Lock,
  MapPin,
  ShieldCheck,
  Tag,
  X,
} from 'lucide-react';
import { ItemMedia } from './ItemMedia.tsx';
import { formatShortDate, ITEM_STATUS_LABELS } from '../lib/constants.ts';
import type { ItemDTO, ProfileDTO } from '../lib/types.ts';

interface ItemDetailModalProps {
  item: ItemDTO | null;
  profile: ProfileDTO | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onSubmitClaim: (payload: {
    foundItemId: number;
    ownershipExplanation: string;
    identifyingDetails: string;
    approxLossDate: string;
    evidence: Array<{
      evidenceType: 'receipt' | 'description' | 'serial_number';
      label: string;
      content: string;
    }>;
  }) => Promise<void>;
}

export const ItemDetailModal: React.FC<ItemDetailModalProps> = ({
  item,
  profile,
  onClose,
  onRequireAuth,
  onSubmitClaim,
}) => {
  const [showClaimForm, setShowClaimForm] = useState(false);
  const [explanation, setExplanation] = useState('');
  const [identifyingDetails, setIdentifyingDetails] = useState('');
  const [approxDate, setApproxDate] = useState('');
  const [evidenceLabel, setEvidenceLabel] = useState('');
  const [evidenceContent, setEvidenceContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleClose = () => {
    setShowClaimForm(false);
    setSubmitted(false);
    setError('');
    setExplanation('');
    setIdentifyingDetails('');
    setEvidenceLabel('');
    setEvidenceContent('');
    onClose();
  };

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item || item.type !== 'found') return;
    setError('');
    if (explanation.trim().length < 10) {
      setError('Please describe how you own this item (at least 10 characters).');
      return;
    }
    if (identifyingDetails.trim().length < 5) {
      setError('Please provide unique identifying details.');
      return;
    }
    setSubmitting(true);
    try {
      const evidence =
        evidenceLabel.trim() && evidenceContent.trim()
          ? [
              {
                evidenceType: 'description' as const,
                label: evidenceLabel.trim(),
                content: evidenceContent.trim(),
              },
            ]
          : [];

      await onSubmitClaim({
        foundItemId: item.id,
        ownershipExplanation: explanation.trim(),
        identifyingDetails: identifyingDetails.trim(),
        approxLossDate: approxDate || item.date,
        evidence,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit ownership claim.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {item && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={handleClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl"
          >
            <div className="relative aspect-[16/9] max-h-72 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <ItemMedia src={item.imageUrl} alt={item.title} category={item.category} />
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close modal"
                className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-slate-950/65 text-white flex items-center justify-center hover:bg-slate-950/85 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 sm:p-7">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium mb-2">
                <span
                  className={
                    item.type === 'found'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-700 dark:text-rose-400'
                  }
                >
                  {item.type === 'found' ? 'Found Item' : 'Lost Item'}
                </span>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                <span className="text-slate-600 dark:text-slate-400">
                  {ITEM_STATUS_LABELS[item.status] ?? item.status}
                </span>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                <span className="text-slate-600 dark:text-slate-400">{item.category}</span>
              </div>

              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                {item.title}
              </h2>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 py-4 border-y border-slate-100 dark:border-slate-800 text-xs">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Location</p>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {item.location}
                      {item.locationDetails ? ` · ${item.locationDetails}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Calendar className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Date</p>
                    <p className="font-medium font-mono-nums text-slate-900 dark:text-slate-100">
                      {formatShortDate(item.date)}
                      {item.time ? ` · ${item.time}` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Tag className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Brand / Color</p>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {[item.brand, item.color].filter(Boolean).join(' · ') || 'Not specified'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Description
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {item.description}
                </p>
              </div>

              {item.distinguishingFeatures && (
                <div className="mt-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Distinguishing Features (Owner / Admin View)
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {item.distinguishingFeatures}
                  </p>
                </div>
              )}

              {item.type === 'found' && item.hasPrivateVerificationNotes && !item.privateNotes && (
                <div className="mt-4 p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-200/70 dark:border-indigo-500/30 flex items-center gap-2.5 text-xs text-indigo-800 dark:text-indigo-300">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>
                    Sensitive identifying details are protected and held privately for administrator verification.
                  </span>
                </div>
              )}

              {item.privateNotes && (
                <div className="mt-4 p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/30 text-xs">
                  <p className="font-semibold text-amber-800 dark:text-amber-300 mb-1">
                    Private Verification Notes (Restricted)
                  </p>
                  <p className="text-amber-900/90 dark:text-amber-200">{item.privateNotes}</p>
                </div>
              )}

              {submitted ? (
                <div className="mt-6 p-5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-center">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto mb-2" />
                  <p className="font-display font-semibold text-emerald-900 dark:text-emerald-200">
                    Ownership Claim Submitted
                  </p>
                  <p className="text-xs text-emerald-800/80 dark:text-emerald-300 mt-1">
                    Your verification details are private. An administrator will review your claim and notify you.
                  </p>
                </div>
              ) : showClaimForm ? (
                <form
                  onSubmit={handleClaim}
                  className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4"
                >
                  <div className="flex items-center gap-2 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Ownership evidence is private and visible only to administrators.</span>
                  </div>

                  {error && (
                    <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
                      {error}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Ownership Explanation
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={explanation}
                      onChange={(e) => setExplanation(e.target.value)}
                      placeholder="Explain where and when you misplaced this item and why it belongs to you..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Unique Identifying Details
                      </label>
                      <input
                        type="text"
                        required
                        value={identifyingDetails}
                        onChange={(e) => setIdentifyingDetails(e.target.value)}
                        placeholder="Engraving, contents, sticker, serial..."
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Approximate Loss Date
                      </label>
                      <input
                        type="date"
                        value={approxDate}
                        onChange={(e) => setApproxDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white font-mono-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Optional Evidence Label
                      </label>
                      <input
                        type="text"
                        value={evidenceLabel}
                        onChange={(e) => setEvidenceLabel(e.target.value)}
                        placeholder="e.g. Receipt # / Serial Number"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Evidence Details / Proof Reference
                      </label>
                      <input
                        type="text"
                        value={evidenceContent}
                        onChange={(e) => setEvidenceContent(e.target.value)}
                        placeholder="Order reference, serial, or link"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowClaimForm(false)}
                      className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="brand-gradient text-white px-5 py-2 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                    >
                      {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Submit Claim
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Close
                  </button>
                  {item.type === 'found' && item.status !== 'returned' && item.status !== 'closed' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!profile) {
                          handleClose();
                          onRequireAuth();
                          return;
                        }
                        setShowClaimForm(true);
                      }}
                      className="brand-gradient text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:opacity-95 transition-opacity cursor-pointer"
                    >
                      Claim This Item
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
