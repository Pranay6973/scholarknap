import { useId } from 'react';

interface BrandLogoProps {
  size?: number;
  showText?: boolean;
  subtitle?: string;
  className?: string;
}

/**
 * Custom geometric ScholarKnap brand mark combining a graduation mortarboard,
 * stacked knapsack satchel body, and verification checkmark.
 */
export function BrandLogo({
  size = 36,
  showText = true,
  subtitle,
  className = '',
}: BrandLogoProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `sk-bg-${uid}`;
  const capId = `sk-cap-${uid}`;
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-sm"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={bgId} x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0f766e" />
            <stop offset="52%" stopColor="#0d9488" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>
          <linearGradient id={capId} x1="14" y1="14" x2="50" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#ccfbf1" />
          </linearGradient>
        </defs>
        <rect x="4" y="4" width="56" height="56" rx="16" fill={`url(#${bgId})`} />
        <rect
          x="4.75"
          y="4.75"
          width="54.5"
          height="54.5"
          rx="15.25"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.5"
        />
        <path d="M32 13L50 22.5L32 32L14 22.5L32 13Z" fill={`url(#${capId})`} />
        <path
          d="M20 29.5V40.5C20 44.2 25.4 47.5 32 47.5C38.6 47.5 44 44.2 44 40.5V29.5L32 36L20 29.5Z"
          fill="#ffffff"
          fillOpacity="0.93"
        />
        <path
          d="M27 39.2L30.8 42.8L37.8 35.6"
          stroke="#0f766e"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="49" cy="24" r="2.2" fill="#fde68a" />
        <path d="M49 26.2V34.5" stroke="#fde68a" strokeWidth="2.2" strokeLinecap="round" />
      </svg>

      {showText && (
        <span className="text-left leading-none">
          <span className="block font-bold tracking-tight text-slate-900 dark:text-white text-[15px]">
            Scholar<span className="text-teal-600 dark:text-teal-400">Knap</span>
          </span>
          {subtitle && (
            <span className="hidden lg:block text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
