import React, { useState } from 'react';
import {
  Briefcase,
  Calculator,
  CreditCard,
  Headphones,
  KeyRound,
  Package,
  Smartphone,
  Wallet,
  BookOpen,
  Watch,
} from 'lucide-react';
import { isValidImageUrl } from '../lib/constants.ts';

interface ItemMediaProps {
  src?: string;
  alt: string;
  category: string;
  className?: string;
}

const CATEGORY_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  'ID Cards': CreditCard,
  'Mobile Phones': Smartphone,
  Wallets: Wallet,
  Books: BookOpen,
  Calculators: Calculator,
  Keys: KeyRound,
  Electronics: Headphones,
  Bags: Briefcase,
  Accessories: Watch,
  Other: Package,
};

const CATEGORY_SURFACE_MAP: Record<string, string> = {
  'ID Cards': 'from-indigo-500/12 via-violet-500/8 to-cyan-500/12 text-indigo-700 dark:text-indigo-300',
  'Mobile Phones': 'from-slate-500/12 via-indigo-500/10 to-cyan-500/12 text-slate-700 dark:text-slate-200',
  Wallets: 'from-violet-500/12 via-slate-500/8 to-indigo-500/12 text-violet-700 dark:text-violet-300',
  Books: 'from-emerald-500/12 via-cyan-500/8 to-indigo-500/10 text-emerald-700 dark:text-emerald-300',
  Calculators: 'from-slate-600/12 via-indigo-500/8 to-slate-500/12 text-slate-700 dark:text-slate-200',
  Keys: 'from-amber-500/12 via-slate-500/8 to-indigo-500/10 text-amber-700 dark:text-amber-300',
  Electronics: 'from-cyan-500/12 via-indigo-500/10 to-violet-500/12 text-cyan-700 dark:text-cyan-300',
  Bags: 'from-indigo-500/14 via-slate-500/8 to-violet-500/10 text-indigo-700 dark:text-indigo-300',
  Accessories: 'from-violet-500/12 via-cyan-500/8 to-slate-500/12 text-violet-700 dark:text-violet-300',
  Other: 'from-slate-500/12 via-indigo-500/8 to-cyan-500/10 text-slate-700 dark:text-slate-300',
};

export const ItemMedia: React.FC<ItemMediaProps> = ({
  src,
  alt,
  category,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const canRenderImg = Boolean(src && isValidImageUrl(src) && !failed);
  const Icon = CATEGORY_ICON_MAP[category] ?? Package;
  const surface = CATEGORY_SURFACE_MAP[category] ?? CATEGORY_SURFACE_MAP['Other'];

  if (canRenderImg) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`w-full h-full bg-gradient-to-br ${surface} flex flex-col items-center justify-center gap-2.5 p-4 border-b border-slate-200/70 dark:border-slate-700/60 ${className}`}
      role="img"
      aria-label={alt}
    >
      <div className="w-12 h-12 rounded-xl bg-white/80 dark:bg-slate-900/70 flex items-center justify-center shadow-sm border border-slate-200/60 dark:border-slate-700/60">
        <Icon className="w-6 h-6" />
      </div>
      <span className="text-xs font-medium tracking-tight opacity-80">{category}</span>
    </div>
  );
};
