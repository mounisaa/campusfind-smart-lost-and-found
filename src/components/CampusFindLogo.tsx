import React from 'react';

interface CampusFindLogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Minimal CampusFind emblem blending a location pin, search lens, and connection node.
 */
export const CampusFindLogo: React.FC<CampusFindLogoProps> = ({
  className = '',
  showWordmark = true,
  size = 'md',
}) => {
  const iconDim = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const textClass =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 select-none ${className}`}>
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconDim}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="campusfind-grad" x1="2" y1="2" x2="34" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="65%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
        </defs>
        <rect width="36" height="36" rx="10" fill="url(#campusfind-grad)" />
        {/* Location pin outline */}
        <path
          d="M18 7C12.753 7 8.5 11.12 8.5 16.202C8.5 22.334 15.868 27.626 17.342 28.613C17.741 28.88 18.259 28.88 18.658 28.613C20.132 27.626 27.5 22.334 27.5 16.202C27.5 11.12 23.247 7 18 7Z"
          stroke="white"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        {/* Search lens inside pin */}
        <circle cx="17.2" cy="15.8" r="4.1" stroke="white" strokeWidth="2.1" />
        {/* Search handle doubling as connection stem */}
        <path
          d="M20.3 18.9L22.6 21.2"
          stroke="white"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        {/* Subtle connected node */}
        <circle cx="17.2" cy="15.8" r="1.35" fill="#67E8F9" />
      </svg>
      {showWordmark && (
        <span
          className={`font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap ${textClass}`}
        >
          CampusFind
        </span>
      )}
    </span>
  );
};
