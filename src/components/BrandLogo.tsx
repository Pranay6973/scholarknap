import { useId } from 'react';

interface BrandLogoProps {
  size?: number;
  showText?: boolean;
  subtitle?: string;
  inverted?: boolean;
  className?: string;
}

/**
 * Official ScholarKnap logo mark matching public/favicon.svg:
 * graduation mortarboard, stacked knapsack satchel body, and verification checkmark.
 */
export function BrandLogo({
  size = 28,
  showText = true,
  subtitle,
  inverted = false,
  className = '',
}: BrandLogoProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `sk-bg-${uid}`;
  const foldId = `sk-fold-${uid}`;
  const inkCls = inverted ? 'text-white' : 'text-[var(--ui-ink)]';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={bgId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0f766e" />
            <stop offset="55%" stopColor="#0d9488" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>
          <linearGradient id={foldId} x1="18" y1="18" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#ccfbf1" stopOpacity="0.92" />
          </linearGradient>
        </defs>
        <rect x="4" y="4" width="56" height="56" rx="14" fill={`url(#${bgId})`} />
        <rect
          x="4.75"
          y="4.75"
          width="54.5"
          height="54.5"
          rx="13.25"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.5"
        />
        <path d="M32 13L50 22.5L32 32L14 22.5L32 13Z" fill={`url(#${foldId})`} />
        <path
          d="M20 29.5V40.5C20 44.2 25.4 47.5 32 47.5C38.6 47.5 44 44.2 44 40.5V29.5L32 36L20 29.5Z"
          fill="#ffffff"
          fillOpacity="0.94"
        />
        <path
          d="M27.5 39.2L31 42.6L37.5 35.8"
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
          <span className={`block font-mono text-[15px] font-semibold tracking-tight ${inkCls}`}>
            ScholarKnap
          </span>
          {subtitle && (
            <span
              className={`hidden lg:block font-mono text-[10px] mt-0.5 ${
                inverted ? 'text-zinc-400' : 'text-[var(--ui-faint)]'
              }`}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
