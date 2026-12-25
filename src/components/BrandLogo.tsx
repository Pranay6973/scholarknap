interface BrandLogoProps {
  size?: number;
  showText?: boolean;
  subtitle?: string;
  inverted?: boolean;
  className?: string;
}

/**
 * Crisp architectural frame ScholarKnap mark inspired by technical grid geometry:
 * 4 square corner brackets framing a minimal graduation-cap + check silhouette.
 */
export function BrandLogo({
  size = 28,
  showText = true,
  subtitle,
  inverted = false,
  className = '',
}: BrandLogoProps) {
  const inkCls = inverted ? 'text-white' : 'text-[var(--ui-ink)]';
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 ${inkCls}`}
        aria-hidden="true"
      >
        <path
          d="M3 10V3H10M22 3H29V10M3 22V29H10M22 29H29V22"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="square"
        />
        <rect x="8.5" y="8.5" width="6.5" height="15" rx="0.75" fill="currentColor" />
        <rect x="17" y="8.5" width="6.5" height="6.5" rx="0.75" fill="currentColor" opacity="0.38" />
        <rect x="17" y="17" width="6.5" height="6.5" rx="0.75" fill="currentColor" />
      </svg>

      {showText && (
        <span className="text-left leading-none">
          <span className={`block font-mono text-[15px] font-semibold tracking-tight ${inkCls}`}>
            ScholarKnap<span className="opacity-55 font-normal">.io</span>
          </span>
          {subtitle && (
            <span className={`hidden lg:block font-mono text-[10px] mt-0.5 ${inverted ? 'text-zinc-400' : 'text-[var(--ui-faint)]'}`}>
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
