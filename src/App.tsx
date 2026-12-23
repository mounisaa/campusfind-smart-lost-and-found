import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  FilePlus2,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PackageCheck,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  ClipboardCheck,
  X,
} from 'lucide-react';
import {
  auth,
  authFetch,
  logOut,
  optionalAuthFetch,
  signInWithGoogle,
} from './lib/firebase.ts';
import type {
  AdminOverviewDTO,
  AppView,
  ClaimDTO,
  DashboardSummaryDTO,
  ItemDTO,
  MatchDTO,
  NotificationDTO,
  ProfileDTO,
  PublicStatsDTO,
  UserRole,
} from './lib/types.ts';
import { CampusFindLogo } from './components/CampusFindLogo.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { AuthPage } from './components/AuthPage.tsx';
import { BrowseItemsView } from './components/BrowseItemsView.tsx';
import { ReportFormView } from './components/ReportFormView.tsx';
import { MatchesView } from './components/MatchesView.tsx';
import { DashboardHomeView } from './components/DashboardHomeView.tsx';
import {
  MyClaimsView,
  MyReportsView,
  NotificationsView,
  ProfileSettingsView,
} from './components/UserViews.tsx';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';
import { ItemDetailModal } from './components/ItemDetailModal.tsx';
import { ToastProvider, useToast } from './components/Toast.tsx';

function CampusFindApp() {
  const { pushToast } = useToast();

  // Theme state synced with <html class="dark">
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('campusfind-theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('campusfind-theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  // Auth & navigation
  const [view, setView] = useState<AppView>('landing');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileDTO | null>(null);

  // Public data
  const [publicStats, setPublicStats] = useState<PublicStatsDTO | null>(null);
  const [allItems, setAllItems] = useState<ItemDTO[]>([]);
  const [publicLoading, setPublicLoading] = useState(true);

  // Authenticated user data
  const [summary, setSummary] = useState<DashboardSummaryDTO | null>(null);
  const [myLost, setMyLost] = useState<ItemDTO[]>([]);
  const [myFound, setMyFound] = useState<ItemDTO[]>([]);
  const [myClaims, setMyClaims] = useState<ClaimDTO[]>([]);
  const [matches, setMatches] = useState<MatchDTO[]>([]);
  const [notifications, setNotifications] = useState<NotificationDTO[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);

  // Admin data
  const [adminOverview, setAdminOverview] = useState<AdminOverviewDTO | null>(null);
  const [adminClaims, setAdminClaims] = useState<Array<ClaimDTO & { privateItemNotes?: string }>>([]);
  const [adminUsers, setAdminUsers] = useState<ProfileDTO[]>([]);

  // Modal state
  const [activeItem, setActiveItem] = useState<ItemDTO | null>(null);

  const loadPublicData = useCallback(async () => {
    setPublicLoading(true);
    try {
      const [statsRes, itemsRes] = await Promise.all([
        fetch('/api/stats/public'),
        optionalAuthFetch('/api/items?limit=60'),
      ]);
      if (statsRes.ok) {
        setPublicStats(await statsRes.json());
      }
      if (itemsRes.ok) {
        const data = await itemsRes.json();
        setAllItems(data.items ?? []);
      }
    } catch (err) {
      console.error('Failed to load public campus data:', err);
    } finally {
      setPublicLoading(false);
    }
  }, []);

  const loadWorkspaceData = useCallback(async (currentProfile: ProfileDTO) => {
    setWorkspaceLoading(true);
    try {
      const [sumRes, repRes, clmRes, matRes, notifRes] = await Promise.all([
        authFetch('/api/dashboard/summary'),
        authFetch('/api/reports/mine'),
        authFetch('/api/claims/mine'),
        authFetch('/api/matches'),
        authFetch('/api/notifications'),
      ]);
      if (sumRes.ok) setSummary(await sumRes.json());
      if (repRes.ok) {
        const d = await repRes.json();
        setMyLost(d.lostItems ?? []);
        setMyFound(d.foundItems ?? []);
      }
      if (clmRes.ok) {
        const d = await clmRes.json();
        setMyClaims(d.claims ?? []);
      }
      if (matRes.ok) {
        const d = await matRes.json();
        setMatches(d.matches ?? []);
      }
      if (notifRes.ok) {
        const d = await notifRes.json();
        setNotifications(d.notifications ?? []);
        setUnreadCount(d.unreadCount ?? 0);
      }

      if (currentProfile.role === 'admin') {
        const [ovRes, acRes, auRes] = await Promise.all([
          authFetch('/api/admin/overview'),
          authFetch('/api/admin/claims'),
          authFetch('/api/admin/users'),
        ]);
        if (ovRes.ok) setAdminOverview(await ovRes.json());
        if (acRes.ok) {
          const d = await acRes.json();
          setAdminClaims(d.claims ?? []);
        }
        if (auRes.ok) {
          const d = await auRes.json();
          setAdminUsers(d.users ?? []);
        }
      }
    } catch (err) {
      console.error('Failed to load workspace data:', err);
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  // Boot public data immediately
  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setProfile(null);
        setSummary(null);
        setMyLost([]);
        setMyFound([]);
        setMyClaims([]);
        setMatches([]);
        setNotifications([]);
        setUnreadCount(0);
        setAdminOverview(null);
        setAdminClaims([]);
        setAdminUsers([]);
        setAuthLoading(false);
        return;
      }

      try {
        const res = await authFetch('/api/profile/me');
        if (res.ok) {
          const data = await res.json();
          const p: ProfileDTO = data.profile;
          setProfile(p);
          await loadWorkspaceData(p);
          await loadPublicData();
          if (view === 'auth' && p.isOnboarded) {
            setView('dashboard');
          }
        }
      } catch (err) {
        console.error('Profile sync failed:', err);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadWorkspaceData, loadPublicData]);

  const navigate = (next: AppView) => {
    setMobileSidebarOpen(false);
    const protectedViews: AppView[] = [
      'dashboard',
      'report-lost',
      'report-found',
      'my-reports',
      'my-claims',
      'matches',
      'notifications',
      'profile',
      'settings',
      'admin',
    ];
    if (protectedViews.includes(next) && !profile) {
      setView('auth');
      return;
    }
    if (next === 'admin' && profile?.role !== 'admin') {
      pushToast('Administrator access required', 'Only verified admins can open the console.', 'error');
      return;
    }
    setView(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoogleSignIn = async () => {
    await signInWithGoogle();
    const res = await authFetch('/api/profile/me');
    if (res.ok) {
      const data = await res.json();
      const p: ProfileDTO = data.profile;
      setProfile(p);
      await loadWorkspaceData(p);
      pushToast(`Welcome, ${p.fullName.split(' ')[0]}!`, 'Signed in securely with Google.');
      if (p.isOnboarded) {
        setView('dashboard');
      }
    }
  };

  const handleCompleteOnboarding = async (payload: {
    fullName: string;
    studentFacultyId: string;
    department: string;
    role: 'student' | 'faculty';
  }) => {
    const res = await authFetch('/api/profile/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error ?? 'Failed to save profile.');
    }
    const data = await res.json();
    setProfile(data.profile);
    pushToast('Campus profile saved', 'You can now report items and submit claims.');
    await loadWorkspaceData(data.profile);
  };

  const handleLogout = async () => {
    await logOut();
    setView('landing');
    pushToast('Signed out', 'See you next time on CampusFind.', 'info');
  };

  const handleOpenItem = async (item: ItemDTO) => {
    setActiveItem(item);
    try {
      const res = await optionalAuthFetch(`/api/items/${item.type}/${item.id}`);
      if (res.ok) {
        const data = await res.json();
        if (data.item) setActiveItem(data.item);
      }
    } catch {
      // keep preview item
    }
  };

  const handleSubmitLost = async (payload: {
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
  }) => {
    const res = await authFetch('/api/lost-items', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? 'Could not submit lost item report.');
    await loadPublicData();
    if (profile) await loadWorkspaceData(profile);
    pushToast(
      payload.isDraft ? 'Draft saved' : 'Lost item reported',
      data.matchesFound > 0
        ? `Found ${data.matchesFound} potential match(es)!`
        : 'We will alert you when a match appears.',
    );
    return { matchesFound: data.matchesFound ?? 0 };
  };

  const handleSubmitFound = async (payload: {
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
  }) => {
    const res = await authFetch('/api/found-items', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? 'Could not submit found item report.');
    await loadPublicData();
    if (profile) await loadWorkspaceData(profile);
    pushToast(
      'Found item logged',
      data.matchesFound > 0
        ? `Matched ${data.matchesFound} active lost report(s).`
        : 'Thank you for helping reunite campus belongings.',
    );
    return { matchesFound: data.matchesFound ?? 0 };
  };

  const handleDeleteItem = async (item: ItemDTO) => {
    const res = await authFetch(`/api/items/${item.type}/${item.id}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      pushToast('Unable to remove item', err.error ?? 'Try again.', 'error');
      return;
    }
    pushToast('Report removed', `"${item.title}" has been deleted.`);
    await loadPublicData();
    if (profile) await loadWorkspaceData(profile);
  };

  const handlePublishDraft = async (id: number) => {
    const res = await authFetch(`/api/lost-items/${id}/publish`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) {
      pushToast('Could not publish draft', data.error ?? 'Try again.', 'error');
      return;
    }
    pushToast('Draft published', data.matchesFound > 0 ? `${data.matchesFound} match(es) detected.` : 'Now visible on campus browse.');
    await loadPublicData();
    if (profile) await loadWorkspaceData(profile);
  };

  const handleSubmitClaim = async (payload: {
    foundItemId: number;
    ownershipExplanation: string;
    identifyingDetails: string;
    approxLossDate: string;
    evidence: Array<{
      evidenceType: 'receipt' | 'description' | 'serial_number';
      label: string;
      content: string;
    }>;
  }) => {
    const res = await authFetch('/api/claims', {
      method: 'POST',
      body: JSON.stringify({ ...payload, itemType: 'found' }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? 'Could not submit ownership claim.');
    pushToast('Claim submitted', 'An administrator will review your private verification details.');
    await loadPublicData();
    if (profile) await loadWorkspaceData(profile);
  };

  const handleMarkRead = async (id: number) => {
    const res = await authFetch(`/api/notifications/${id}/read`, { method: 'POST' });
    if (res.ok) {
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    }
  };

  const handleMarkAllRead = async () => {
    const res = await authFetch('/api/notifications/read-all', { method: 'POST' });
    if (res.ok) {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    }
  };

  const handleSaveProfile = async (payload: Partial<ProfileDTO>) => {
    const res = await authFetch('/api/profile/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      pushToast('Save failed', data.error ?? 'Check your fields.', 'error');
      return;
    }
    setProfile(data.profile);
    pushToast('Profile updated', 'Your changes have been saved.');
  };

  const handleAdminReviewClaim = async (
    claimId: number,
    status: 'under_review' | 'approved' | 'rejected' | 'completed',
    adminNotes: string,
    collectionInstructions: string,
  ) => {
    const res = await authFetch(`/api/admin/claims/${claimId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, adminNotes, collectionInstructions }),
    });
    const data = await res.json();
    if (!res.ok) {
      pushToast('Action blocked', data.error ?? 'Unable to update claim.', 'error');
      return;
    }
    pushToast(
      status === 'completed' ? 'Successfully Reunited!' : 'Claim decision recorded',
      'The claimant has been notified and the audit trail updated.',
    );
    await loadPublicData();
    if (profile) await loadWorkspaceData(profile);
  };

  const handleAdminUpdateRole = async (userId: number, role: UserRole) => {
    const res = await authFetch(`/api/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      pushToast('Update failed', err.error ?? 'Unable to change role.', 'error');
      return;
    }
    pushToast('Role updated', `User role changed to ${role}.`);
    if (profile) await loadWorkspaceData(profile);
  };

  // ---------- Render Landing or Auth Views ----------

  if (view === 'landing') {
    return (
      <>
        <LandingPage
          stats={publicStats}
          recentItems={allItems}
          isLoading={publicLoading}
          profile={profile}
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          onNavigate={navigate}
          onOpenItem={handleOpenItem}
        />
        <ItemDetailModal
          item={activeItem}
          profile={profile}
          onClose={() => setActiveItem(null)}
          onRequireAuth={() => setView('auth')}
          onSubmitClaim={handleSubmitClaim}
        />
      </>
    );
  }

  if (view === 'auth') {
    return (
      <AuthPage
        profile={profile}
        authLoading={authLoading}
        onGoogleSignIn={handleGoogleSignIn}
        onCompleteOnboarding={handleCompleteOnboarding}
        onBackHome={() => setView('landing')}
        onGoDashboard={() => setView('dashboard')}
      />
    );
  }

  // ---------- Public Browse Wrapper (when signed out) ----------
  if (view === 'browse' && !profile) {
    return (
      <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0f172a] text-slate-900 dark:text-slate-100">
        <header className="sticky top-0 z-40 glass-surface border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
            <button type="button" onClick={() => setView('landing')} className="cursor-pointer">
              <CampusFindLogo size="md" />
            </button>
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
              <button type="button" onClick={() => setView('landing')} className="hover:text-indigo-600 cursor-pointer">Home</button>
              <button type="button" onClick={() => setView('browse')} className="text-indigo-600 dark:text-indigo-400 cursor-pointer">Browse Items</button>
            </nav>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsDark((d) => !d)}
                aria-label="Toggle color theme"
                className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setView('auth')}
                className="brand-gradient text-white text-sm font-semibold px-4 py-2 rounded-lg cursor-pointer whitespace-nowrap"
              >
                Sign In
              </button>
            </div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-5 sm:px-8 py-10">
          <BrowseItemsView
            items={allItems}
            isLoading={publicLoading}
            onOpenItem={handleOpenItem}
            onRefresh={loadPublicData}
          />
        </main>
        <ItemDetailModal
          item={activeItem}
          profile={null}
          onClose={() => setActiveItem(null)}
          onRequireAuth={() => setView('auth')}
          onSubmitClaim={handleSubmitClaim}
        />
      </div>
    );
  }

  // ---------- Authenticated Workspace Layout (Sidebar + Main Viewport) ----------

  const navItems: Array<{ id: AppView; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'browse', label: 'Browse Items', icon: Search },
    { id: 'report-lost', label: 'Report Lost', icon: FilePlus2 },
    { id: 'report-found', label: 'Report Found', icon: PackageCheck },
    { id: 'matches', label: 'Potential Matches', icon: Sparkles, badge: matches.length || undefined },
    { id: 'my-reports', label: 'My Reports', icon: FolderOpen },
    { id: 'my-claims', label: 'My Claims', icon: ClipboardCheck },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount || undefined },
    ...(profile?.role === 'admin'
      ? [{ id: 'admin' as AppView, label: 'Admin Console', icon: ShieldCheck }]
      : []),
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const renderSidebarContent = () => (
    <div className="h-full flex flex-col">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
        <button type="button" onClick={() => setView('landing')} className="cursor-pointer">
          <CampusFindLogo size="sm" />
        </button>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          className="lg:hidden p-1.5 text-slate-500"
          aria-label="Close sidebar"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="font-mono-nums text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
        <button
          type="button"
          onClick={() => setIsDark((d) => !d)}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0f172a] text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.2 }}
              className="relative w-64 max-w-[85vw] h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-xl"
            >
              {renderSidebarContent()}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-8 glass-surface border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate">
              CampusFind <span className="mx-1.5 text-slate-300 dark:text-slate-700">/</span>{' '}
              <span className="text-slate-900 dark:text-white font-semibold capitalize">
                {view.replaceAll('-', ' ')}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('notifications')}
              aria-label="Open notifications"
              className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-indigo-600 text-white text-[10px] font-mono-nums font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>
            {profile && (
              <button
                type="button"
                onClick={() => navigate('profile')}
                className="flex items-center gap-2.5 text-left cursor-pointer"
              >
                <span className="hidden sm:block text-xs font-semibold text-slate-800 dark:text-slate-100 max-w-[140px] truncate">
                  {profile.fullName}
                </span>
                <span className="w-8 h-8 rounded-full brand-gradient text-white text-xs font-bold flex items-center justify-center">
                  {(profile.fullName || 'U').slice(0, 1).toUpperCase()}
                </span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              {view === 'dashboard' && profile && (
                <DashboardHomeView
                  profile={profile}
                  summary={summary}
                  isLoading={workspaceLoading}
                  onNavigate={navigate}
                  onOpenItem={handleOpenItem}
                />
              )}
              {view === 'browse' && (
                <BrowseItemsView
                  items={allItems}
                  isLoading={publicLoading}
                  onOpenItem={handleOpenItem}
                  onRefresh={loadPublicData}
                />
              )}
              {view === 'report-lost' && (
                <ReportFormView
                  mode="lost"
                  onSubmitLost={handleSubmitLost}
                  onSubmitFound={handleSubmitFound}
                  onDone={(target) => navigate(target)}
                />
              )}
              {view === 'report-found' && (
                <ReportFormView
                  mode="found"
                  onSubmitLost={handleSubmitLost}
                  onSubmitFound={handleSubmitFound}
                  onDone={(target) => navigate(target)}
                />
              )}
              {view === 'matches' && (
                <MatchesView
                  matches={matches}
                  isLoading={workspaceLoading}
                  onOpenItem={handleOpenItem}
                />
              )}
              {view === 'my-reports' && (
                <MyReportsView
                  lostItems={myLost}
                  foundItems={myFound}
                  isLoading={workspaceLoading}
                  onOpenItem={handleOpenItem}
                  onDeleteItem={handleDeleteItem}
                  onPublishDraft={handlePublishDraft}
                  onNavigate={navigate}
                />
              )}
              {view === 'my-claims' && (
                <MyClaimsView
                  claims={myClaims}
                  isLoading={workspaceLoading}
                  onNavigate={navigate}
                />
              )}
              {view === 'notifications' && (
                <NotificationsView
                  notifications={notifications}
                  isLoading={workspaceLoading}
                  onMarkRead={handleMarkRead}
                  onMarkAllRead={handleMarkAllRead}
                  onNavigate={navigate}
                />
              )}
              {view === 'profile' && profile && (
                <ProfileSettingsView
                  profile={profile}
                  mode="profile"
                  isDark={isDark}
                  onToggleTheme={() => setIsDark((d) => !d)}
                  onSaveProfile={handleSaveProfile}
                />
              )}
              {view === 'settings' && profile && (
                <ProfileSettingsView
                  profile={profile}
                  mode="settings"
                  isDark={isDark}
                  onToggleTheme={() => setIsDark((d) => !d)}
                  onSaveProfile={handleSaveProfile}
                />
              )}
              {view === 'admin' && profile?.role === 'admin' && (
                <AdminDashboardView
                  overview={adminOverview}
                  claims={adminClaims}
                  allItems={allItems}
                  users={adminUsers}
                  isLoading={workspaceLoading}
                  currentProfileId={profile.id}
                  onReviewClaim={handleAdminReviewClaim}
                  onDeleteItem={handleDeleteItem}
                  onUpdateUserRole={handleAdminUpdateRole}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <ItemDetailModal
        item={activeItem}
        profile={profile}
        onClose={() => setActiveItem(null)}
        onRequireAuth={() => setView('auth')}
        onSubmitClaim={handleSubmitClaim}
      />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <CampusFindApp />
    </ToastProvider>
  );
}
