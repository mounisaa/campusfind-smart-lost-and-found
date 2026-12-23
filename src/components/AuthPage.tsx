import React, { useState } from 'react';
import { ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import { CampusFindLogo } from './CampusFindLogo.tsx';
import { DEPARTMENTS, GENERATED_ITEM_IMAGES } from '../lib/constants.ts';
import type { ProfileDTO } from '../lib/types.ts';

interface AuthPageProps {
  profile: ProfileDTO | null;
  authLoading: boolean;
  onGoogleSignIn: () => Promise<void>;
  onCompleteOnboarding: (payload: {
    fullName: string;
    studentFacultyId: string;
    department: string;
    role: 'student' | 'faculty';
  }) => Promise<void>;
  onBackHome: () => void;
  onGoDashboard: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  profile,
  authLoading,
  onGoogleSignIn,
  onCompleteOnboarding,
  onBackHome,
  onGoDashboard,
}) => {
  const [signingIn, setSigningIn] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [studentFacultyId, setStudentFacultyId] = useState(profile?.studentFacultyId ?? '');
  const [department, setDepartment] = useState(
    profile?.department || DEPARTMENTS[0],
  );
  const [role, setRole] = useState<'student' | 'faculty'>(
    profile?.role === 'faculty' ? 'faculty' : 'student',
  );

  const handleGoogleClick = async () => {
    setError('');
    setSigningIn(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or blocked. Please try again.',
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim() || !studentFacultyId.trim()) {
      setError('Please enter your full name and campus ID.');
      return;
    }
    setSaving(true);
    try {
      await onCompleteOnboarding({
        fullName: fullName.trim(),
        studentFacultyId: studentFacultyId.trim(),
        department,
        role,
      });
      onGoDashboard();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save your campus profile.',
      );
    } finally {
      setSaving(false);
    }
  };

  const needsOnboarding = Boolean(profile && !profile.isOnboarded);

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#f8fafc] dark:bg-[#0f172a]">
      {/* Left split-screen campus visual */}
      <div className="hidden lg:block lg:col-span-6 relative overflow-hidden">
        <img
          src={GENERATED_ITEM_IMAGES.authLibrary}
          alt="Modern university library atrium"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/25" />
        <div className="relative h-full p-12 flex flex-col justify-between text-white">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm text-white/85 hover:text-white transition-colors w-fit cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to CampusFind
          </button>

          <div className="max-w-md">
            <CampusFindLogo size="lg" className="[&_span]:text-white mb-6" />
            <h1 className="font-display text-3xl font-bold leading-tight tracking-tight">
              A trusted space to recover what belongs on campus.
            </h1>
            <p className="mt-4 text-sm text-slate-200 leading-relaxed">
              Every lost report, found submission, and ownership claim is tied to a verified campus account so personal items reach their rightful owners safely.
            </p>
            <div className="mt-8 pt-6 border-t border-white/15 flex items-center gap-3 text-xs text-slate-200">
              <ShieldCheck className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>Administrator privileges are strictly managed server-side.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right clean auth / campus profile form */}
      <div className="lg:col-span-6 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex items-center justify-between">
            <CampusFindLogo size="md" />
            <button
              type="button"
              onClick={onBackHome}
              className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            >
              Back
            </button>
          </div>

          {!needsOnboarding ? (
            <div className="p-8 sm:p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Sign in to CampusFind
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Use your verified Google account to report items, view matches, and submit ownership claims.
              </p>

              {error && (
                <div className="mt-5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs font-medium text-rose-700 dark:text-rose-300">
                  {error}
                </div>
              )}

              <button
                type="button"
                disabled={signingIn || authLoading}
                onClick={handleGoogleClick}
                className="mt-7 w-full flex items-center justify-center gap-3 px-5 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold text-sm hover:opacity-92 transition-opacity disabled:opacity-60 cursor-pointer"
              >
                {signingIn || authLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.08.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.1A12 12 0 0 0 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.37-2.29v-3.1H1.26A12 12 0 0 0 0 12c0 1.94.46 3.77 1.26 5.39l4.01-3.1z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.61l4.01 3.1c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                )}
                <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
              </button>

              <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs text-slate-500 dark:text-slate-400">
                <p>New students and faculty will complete their campus ID and department on the next step.</p>
                <p>
                  Want to look around first?{' '}
                  <button
                    type="button"
                    onClick={onBackHome}
                    className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Return to homepage
                  </button>
                </p>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleOnboardingSubmit}
              className="p-8 sm:p-10 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5"
            >
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Complete Campus Profile
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  Signed in as <span className="font-medium text-slate-800 dark:text-slate-200">{profile?.email}</span>
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs font-medium text-rose-700 dark:text-rose-300">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Student / Faculty ID
                </label>
                <input
                  type="text"
                  required
                  value={studentFacultyId}
                  onChange={(e) => setStudentFacultyId(e.target.value)}
                  placeholder="e.g. STU-2026-104"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white font-mono-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Department
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              {profile?.role !== 'admin' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Campus Role
                  </label>
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                    {(['student', 'faculty'] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRole(r)}
                        className={`py-2 text-xs font-semibold rounded-md capitalize transition-colors cursor-pointer ${
                          role === r
                            ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Administrator privileges are assigned exclusively through campus security review.
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full brand-gradient text-white font-semibold text-sm py-3 rounded-xl hover:opacity-95 transition-opacity inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Profile & Continue
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
