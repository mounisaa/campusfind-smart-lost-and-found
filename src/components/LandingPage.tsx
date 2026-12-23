import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bell,
  FilePlus2,
  MapPin,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { CampusFindLogo } from './CampusFindLogo.tsx';
import { ItemMedia } from './ItemMedia.tsx';
import { AnimatedCounter } from './AnimatedCounter.tsx';
import {
  formatShortDate,
  GENERATED_ITEM_IMAGES,
  ITEM_STATUS_LABELS,
} from '../lib/constants.ts';
import type { AppView, ItemDTO, ProfileDTO, PublicStatsDTO } from '../lib/types.ts';

interface LandingPageProps {
  stats: PublicStatsDTO | null;
  recentItems: ItemDTO[];
  isLoading: boolean;
  profile: ProfileDTO | null;
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (view: AppView) => void;
  onOpenItem: (item: ItemDTO) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  stats,
  recentItems,
  isLoading,
  profile,
  isDark,
  onToggleTheme,
  onNavigate,
  onOpenItem,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const previewFound = recentItems.find((i) => i.type === 'found');
  const previewLost = recentItems.find((i) => i.type === 'lost');

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0f172a] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Floating single-row 3-zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 glass-surface border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-lg"
            aria-label="CampusFind Home"
          >
            <CampusFindLogo size="md" />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Browse Items
            </button>
            <button
              type="button"
              onClick={() => scrollTo('how-it-works')}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollTo('features')}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              About
            </button>
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            {profile ? (
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="brand-gradient text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-sm hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Dashboard
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 px-3 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="brand-gradient text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-sm hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Get Started
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4 space-y-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigate('browse');
              }}
              className="block w-full text-left py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Browse Items
            </button>
            <button
              type="button"
              onClick={() => scrollTo('how-it-works')}
              className="block w-full text-left py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollTo('features')}
              className="block w-full text-left py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              About
            </button>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigate(profile ? 'dashboard' : 'auth');
                }}
                className="flex-1 brand-gradient text-white text-sm font-semibold py-2.5 rounded-lg"
              >
                {profile ? 'Open Dashboard' : 'Get Started'}
              </button>
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label="Switch color theme"
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-12 pb-12 lg:pt-16 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400 mb-4 tracking-tight">
              Lost Something? Let&apos;s Find It Together.
            </p>
            <h1
              className="font-display font-bold tracking-tight text-slate-900 dark:text-white text-balance leading-[1.08]"
              style={{ fontSize: 'clamp(2.5rem, 4.4vw, 3.9rem)' }}
            >
              Lost It?{' '}
              <span className="brand-gradient-text">Let&apos;s Find It.</span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Your campus, connected. Report lost belongings, discover found items,
              and reunite with what matters through smart matching and verified handover.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate(profile ? 'report-lost' : 'auth')}
                className="brand-gradient text-white font-semibold text-sm px-6 py-3 rounded-xl shadow-md shadow-indigo-500/20 hover:opacity-95 transition-opacity inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                Report Lost Item
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate(profile ? 'report-found' : 'auth')}
                className="bg-white dark:bg-slate-800/90 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 font-semibold text-sm px-6 py-3 rounded-xl hover:border-indigo-300 dark:hover:border-indigo-500/60 transition-colors whitespace-nowrap cursor-pointer"
              >
                I Found Something
              </button>
            </div>
            <p className="mt-6 text-xs text-slate-500 dark:text-slate-400">
              Verified campus access · Private ownership evidence · Safe desk pickup
            </p>
          </div>

          <div className="lg:col-span-6 relative min-h-[340px] lg:min-h-[440px]">
            <div className="relative h-full w-full rounded-2xl overflow-hidden border border-slate-200/80 dark:border-slate-800 shadow-xl shadow-slate-900/5 dark:shadow-black/30">
              <img
                src={GENERATED_ITEM_IMAGES.heroCampus}
                alt="University campus courtyard connected with CampusFind"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />

              {/* Subtle floating connected-item cards grounded in real database records */}
              {previewFound && (
                <motion.button
                  type="button"
                  onClick={() => onOpenItem(previewFound)}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.15 }}
                  className="hidden sm:flex items-center gap-3 absolute left-5 bottom-5 max-w-[260px] p-2.5 rounded-xl bg-white/95 dark:bg-slate-900/92 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 shadow-lg text-left hover:scale-[1.02] transition-transform animate-float-gentle cursor-pointer"
                >
                  <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0">
                    <ItemMedia
                      src={previewFound.imageUrl}
                      alt={previewFound.title}
                      category={previewFound.category}
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      Found · {previewFound.location}
                    </p>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {previewFound.title}
                    </p>
                  </div>
                </motion.button>
              )}

              {previewLost && (
                <motion.button
                  type="button"
                  onClick={() => onOpenItem(previewLost)}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.25 }}
                  className="hidden sm:flex items-center gap-2.5 absolute right-5 top-5 max-w-[240px] p-2.5 rounded-xl bg-white/95 dark:bg-slate-900/92 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/80 shadow-lg text-left hover:scale-[1.02] transition-transform cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 flex items-center justify-center shrink-0 text-indigo-600 dark:text-indigo-400">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-indigo-700 dark:text-indigo-400">
                      Match Active
                    </p>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {previewLost.title}
                    </p>
                  </div>
                </motion.button>
              )}
            </div>
          </div>
        </div>

        {/* Full-width 4-column Live Database Statistics Strip */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          {[
            { label: 'Items Reported', value: stats?.itemsReported ?? 0, sub: 'Active & archived records' },
            { label: 'Items Found', value: stats?.itemsFound ?? 0, sub: 'Logged by campus community' },
            { label: 'Successful Returns', value: stats?.successfulReturns ?? 0, sub: 'Verified handovers completed' },
            { label: 'Active Users', value: stats?.activeUsers ?? 0, sub: 'Students, faculty & staff' },
          ].map((stat, idx) => (
            <div key={stat.label} className={`p-6 ${idx % 2 === 1 ? 'border-l border-slate-200 dark:border-slate-800 lg:border-l-0' : ''}`}>
              <p className="text-3xl font-display font-bold text-slate-900 dark:text-white tracking-tight">
                {isLoading && !stats ? '—' : <AnimatedCounter value={stat.value} />}
              </p>
              <p className="mt-1.5 text-sm font-medium text-slate-800 dark:text-slate-200">
                {stat.label}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{stat.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20 border-t border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Three clear steps from lost to recovered.
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            Designed so any student or faculty member can log an item in under two minutes and recover it safely.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              num: '01',
              title: 'Report an Item',
              body: 'Submit a structured lost or found report with category, brand, campus building, approximate time, and optional photo.',
              icon: FilePlus2,
            },
            {
              num: '02',
              title: 'Find a Match',
              body: 'Our deterministic 7-factor scorer compares category, title, description, location, color, brand, and date proximity automatically.',
              icon: Search,
            },
            {
              num: '03',
              title: 'Verify and Recover',
              body: 'Submit private ownership evidence for administrator review. Approved owners receive safe campus desk pickup instructions.',
              icon: UserCheck,
            },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="p-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col"
              >
                <div className="flex items-center justify-between mb-6">
                  <span className="font-mono-nums text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                    {step.num}
                  </span>
                  <Icon className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                </div>
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {step.body}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Items */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20 border-t border-slate-200/70 dark:border-slate-800/70">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Recently Reported on Campus
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Latest verified entries across libraries, labs, lecture halls, and common areas.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            Browse all items
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {isLoading && recentItems.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-200 dark:bg-slate-800" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-1/3 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-5 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-3 w-1/2 bg-slate-200 dark:bg-slate-800 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : recentItems.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
            <p className="text-base font-medium text-slate-800 dark:text-slate-200">
              No campus items reported yet.
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Sign in to submit the first lost or found report.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentItems.slice(0, 6).map((item) => (
              <article
                key={`${item.type}-${item.id}`}
                className="group rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-600/60 transition-colors flex flex-col"
              >
                <div className="aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-slate-800">
                  <ItemMedia
                    src={item.imageUrl}
                    alt={item.title}
                    category={item.category}
                    className="group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-2 text-xs font-medium">
                    <span
                      className={
                        item.type === 'found'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }
                    >
                      {item.type === 'found' ? 'Found' : 'Lost'}
                    </span>
                    <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {ITEM_STATUS_LABELS[item.status] ?? item.status}
                    </span>
                    <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                    <span className="text-slate-500 dark:text-slate-400 truncate">
                      {item.category}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-white line-clamp-1">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <span>{item.location}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-nums">{formatShortDate(item.date)}</span>
                  </p>
                  <div className="mt-auto pt-4">
                    <button
                      type="button"
                      onClick={() => onOpenItem(item)}
                      className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      View Details
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Features Asymmetric Grid */}
      <section id="features" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20 border-t border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Built for campus trust and fast recovery.
          </h2>
          <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
            Every workflow keeps sensitive identifiers private while surfacing likely matches quickly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-7 p-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mb-4" />
            <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              Smart Matching
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-lg">
              Automatically scores newly submitted lost and found reports across seven weighted dimensions — category, title, description, location, color, brand, and date window — to highlight high-similarity candidates.
            </p>
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <p className="font-mono-nums font-semibold text-slate-900 dark:text-white">20%</p>
                <p className="text-slate-500 dark:text-slate-400">Category</p>
              </div>
              <div>
                <p className="font-mono-nums font-semibold text-slate-900 dark:text-white">20%</p>
                <p className="text-slate-500 dark:text-slate-400">Title Match</p>
              </div>
              <div>
                <p className="font-mono-nums font-semibold text-slate-900 dark:text-white">20%</p>
                <p className="text-slate-500 dark:text-slate-400">Description</p>
              </div>
              <div>
                <p className="font-mono-nums font-semibold text-slate-900 dark:text-white">15%</p>
                <p className="text-slate-500 dark:text-slate-400">Location</p>
              </div>
            </div>
          </div>

          <div className="md:col-span-5 p-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mb-4" />
            <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              Secure Ownership Verification
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Found-item reports keep distinguishing notes hidden from public listings. Claimants submit private proof reviewed strictly by campus administrators.
            </p>
          </div>

          {[
            {
              title: 'Easy Item Reporting',
              body: 'Guided 4-step lost and found forms with draft saving, category tagging, and drag-and-drop photo previews.',
              icon: FilePlus2,
            },
            {
              title: 'Campus Location Search',
              body: 'Filter by building, date window, category, and status across grid or compact table layouts.',
              icon: MapPin,
            },
            {
              title: 'Instant Notifications',
              body: 'Database-backed alerts notify reporters and claimants when potential matches or claim decisions happen.',
              icon: Bell,
            },
            {
              title: 'Safe Item Recovery',
              body: 'Every claim decision writes to an audit trail and delivers clear pickup instructions for verified handover.',
              icon: UserCheck,
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="md:col-span-3 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              >
                <Icon className="w-5 h-5 text-indigo-600 dark:text-indigo-400 mb-3.5" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {feat.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {feat.body}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-20">
        <div className="rounded-2xl brand-gradient p-10 sm:p-12 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Connecting Lost Things With Their Owners.
            </h2>
            <p className="mt-2 text-indigo-100 text-sm sm:text-base max-w-xl">
              Join your university community on CampusFind to protect belongings and return found items effortlessly.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(profile ? 'dashboard' : 'auth')}
            className="bg-white text-indigo-700 font-semibold text-sm px-6 py-3 rounded-xl hover:bg-indigo-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {profile ? 'Go to Dashboard' : 'Get Started Free'}
          </button>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <CampusFindLogo size="sm" />
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Smart Campus Lost and Found Management System
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600 dark:text-slate-400">
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Browse Items
            </button>
            <button
              type="button"
              onClick={() => scrollTo('how-it-works')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => onNavigate(profile ? 'dashboard' : 'auth')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              {profile ? 'Dashboard' : 'Login'}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
              aria-label="Toggle dark mode"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{isDark ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
        <div className="border-t border-slate-100 dark:border-slate-800/80 py-4 text-center text-xs text-slate-500 dark:text-slate-500">
          © {new Date().getFullYear()} CampusFind. All campus reports and claims are privately audited.
        </div>
      </footer>
    </div>
  );
};
