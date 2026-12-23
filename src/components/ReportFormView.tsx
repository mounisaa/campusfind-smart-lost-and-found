import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Lock,
  Trash2,
} from 'lucide-react';
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from '../lib/constants.ts';

interface ReportFormViewProps {
  mode: 'lost' | 'found';
  onSubmitLost: (payload: {
    title: string;
    category: string;
    description: string;
    brand: string;
    color: string;
    distinguishingFeatures: string;
    dateLost: string;
    timeLost: string;
    location: string;
    locationDetails: string;
    imageUrl: string;
    isDraft: boolean;
  }) => Promise<{ matchesFound: number }>;
  onSubmitFound: (payload: {
    title: string;
    category: string;
    description: string;
    brand: string;
    color: string;
    privateNotes: string;
    dateFound: string;
    timeFound: string;
    location: string;
    locationDetails: string;
    imageUrl: string;
  }) => Promise<{ matchesFound: number }>;
  onDone: (target: 'dashboard' | 'matches' | 'my-reports') => void;
}

const STEPS = [
  'Item Information',
  'Location & Date',
  'Photo Upload',
  'Review & Submit',
];

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File is not a valid image.'));
      img.onload = () => {
        const maxSide = 1000;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const ReportFormView: React.FC<ReportFormViewProps> = ({
  mode,
  onSubmitLost,
  onSubmitFound,
  onDone,
}) => {
  const isLost = mode === 'lost';
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState(0);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(ITEM_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [brand, setBrand] = useState('');
  const [color, setColor] = useState('');
  const [secretNote, setSecretNote] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('');
  const [location, setLocation] = useState<string>(CAMPUS_LOCATIONS[0]);
  const [locationDetails, setLocationDetails] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successResult, setSuccessResult] = useState<{ matchesFound: number; isDraft: boolean } | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setUploadError('Please upload a JPG, PNG, or WEBP image.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setUploadError('Please choose an image smaller than 6 MB.');
      return;
    }
    try {
      const dataUrl = await compressImageFile(file);
      setImageUrl(dataUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to process image.');
    }
  };

  const canAdvance = () => {
    setFormError('');
    if (step === 0) {
      if (title.trim().length < 2) {
        setFormError('Please enter the item name.');
        return false;
      }
      if (description.trim().length < 5) {
        setFormError('Please provide a short description (at least 5 characters).');
        return false;
      }
    }
    if (step === 1) {
      if (!date) {
        setFormError('Please select a date.');
        return false;
      }
    }
    return true;
  };

  const submitReport = async (isDraft = false) => {
    setFormError('');
    setSubmitting(true);
    try {
      if (isLost) {
        const res = await onSubmitLost({
          title: title.trim(),
          category,
          description: description.trim(),
          brand: brand.trim(),
          color: color.trim(),
          distinguishingFeatures: secretNote.trim(),
          dateLost: date,
          timeLost: time,
          location,
          locationDetails: locationDetails.trim(),
          imageUrl,
          isDraft,
        });
        setSuccessResult({ matchesFound: res.matchesFound, isDraft });
      } else {
        const res = await onSubmitFound({
          title: title.trim(),
          category,
          description: description.trim(),
          brand: brand.trim(),
          color: color.trim(),
          privateNotes: secretNote.trim(),
          dateFound: date,
          timeFound: time,
          location,
          locationDetails: locationDetails.trim(),
          imageUrl,
        });
        setSuccessResult({ matchesFound: res.matchesFound, isDraft: false });
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  if (successResult) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-xl mx-auto p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center"
      >
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          {successResult.isDraft
            ? 'Draft saved safely'
            : isLost
              ? 'Your lost item has been reported successfully!'
              : 'Thank you for helping someone find their belongings!'}
        </h2>
        <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          {successResult.isDraft
            ? 'You can finish and publish this report anytime from My Reports.'
            : successResult.matchesFound > 0
              ? `Our matching engine found ${successResult.matchesFound} potential ${successResult.matchesFound === 1 ? 'match' : 'matches'} right away.`
              : 'We will notify you automatically whenever a matching report is submitted.'}
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          {successResult.matchesFound > 0 ? (
            <button
              type="button"
              onClick={() => onDone('matches')}
              className="brand-gradient text-white font-semibold text-sm px-5 py-2.5 rounded-xl cursor-pointer"
            >
              View Potential Matches
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onDone('my-reports')}
              className="brand-gradient text-white font-semibold text-sm px-5 py-2.5 rounded-xl cursor-pointer"
            >
              View My Reports
            </button>
          )}
          <button
            type="button"
            onClick={() => onDone('dashboard')}
            className="px-5 py-2.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            Back to Dashboard
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          {isLost ? 'Report a Lost Item' : 'Report a Found Item'}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {isLost
            ? 'Share enough detail for smart matching while keeping private features safe.'
            : 'Avoid exposing sensitive identifying marks publicly so administrators can verify the owner.'}
        </p>
      </div>

      {/* Step progress bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {STEPS.map((label, idx) => {
          const active = idx === step;
          const completed = idx < step;
          return (
            <button
              key={label}
              type="button"
              onClick={() => idx < step && setStep(idx)}
              className={`p-3 rounded-xl border text-left transition-colors ${
                active
                  ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/10'
                  : completed
                    ? 'border-emerald-200 dark:border-emerald-500/30 bg-white dark:bg-slate-900 cursor-pointer'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 opacity-70'
              }`}
            >
              <span
                className={`font-mono-nums text-xs font-semibold ${
                  active
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : completed
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-400'
                }`}
              >
                0{idx + 1}
              </span>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mt-0.5 truncate">
                {label}
              </p>
            </button>
          );
        })}
      </div>

      {/* Form Card */}
      <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
        {formError && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs font-medium text-rose-700 dark:text-rose-300">
            {formError}
          </div>
        )}

        {step === 0 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Item Name
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Black Scientific Calculator"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {ITEM_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Public Description
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe general appearance, size, and context..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Brand (optional)
                </label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. Casio, Apple, Sony"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Primary Color (optional)
                </label>
                <input
                  type="text"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  placeholder="e.g. Black, Navy, Silver"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                <Lock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                {isLost ? 'Distinguishing Features (kept private)' : 'Private Verification Notes (hidden from public)'}
              </label>
              <textarea
                rows={2}
                value={secretNote}
                onChange={(e) => setSecretNote(e.target.value)}
                placeholder={
                  isLost
                    ? 'Engraving, case sticker, wallpaper, or hidden scuff...'
                    : 'Details only the rightful owner would know (serial, contents, mark)...'
                }
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {isLost ? 'Date Lost' : 'Date Found'}
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Approximate Time (optional)
                </label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Campus Location
              </label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>{loc}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Specific Area / Room (optional)
              </label>
              <input
                type="text"
                value={locationDetails}
                onChange={(e) => setLocationDetails(e.target.value)}
                placeholder="e.g. Level 2 Quiet Zone, Room 204 Front Row"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="hidden"
            />
            {imageUrl ? (
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 max-h-80">
                <img
                  src={imageUrl}
                  alt="Uploaded preview"
                  className="w-full h-72 object-cover"
                />
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="absolute top-3 right-3 px-3 py-1.5 rounded-lg bg-slate-950/75 text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-950 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`p-12 rounded-2xl border-2 border-dashed text-center transition-colors cursor-pointer ${
                  dragActive
                    ? 'border-indigo-500 bg-indigo-50/60 dark:bg-indigo-500/10'
                    : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400'
                }`}
              >
                <ImagePlus className="w-8 h-8 text-slate-400 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Drag and drop a photograph, or click to browse
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  JPG, PNG, or WEBP up to 6 MB · Optional
                </p>
              </div>
            )}
            {uploadError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{uploadError}</p>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Review Report Summary
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-sm">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Item Name</p>
                <p className="font-semibold text-slate-900 dark:text-white">{title}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Category</p>
                <p className="font-medium text-slate-900 dark:text-white">{category}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Location</p>
                <p className="font-medium text-slate-900 dark:text-white">
                  {location}{locationDetails ? ` · ${locationDetails}` : ''}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Date & Time</p>
                <p className="font-medium font-mono-nums text-slate-900 dark:text-white">
                  {date}{time ? ` · ${time}` : ''}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Brand / Color</p>
                <p className="font-medium text-slate-900 dark:text-white">
                  {[brand, color].filter(Boolean).join(' · ') || 'Not specified'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Photo</p>
                <p className="font-medium text-slate-900 dark:text-white">
                  {imageUrl ? 'Attached' : 'None'}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">Description</p>
                <p className="text-slate-700 dark:text-slate-300 mt-0.5">{description}</p>
              </div>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={step === 0 || submitting}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <div className="flex items-center gap-2.5">
            {step === 3 && isLost && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => submitReport(true)}
                className="px-4 py-2.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-300 cursor-pointer"
              >
                Save Draft
              </button>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => canAdvance() && setStep((s) => s + 1)}
                className="brand-gradient text-white text-sm font-semibold px-5 py-2.5 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={() => submitReport(false)}
                className="brand-gradient text-white text-sm font-semibold px-6 py-2.5 rounded-xl inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                Submit Report
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
