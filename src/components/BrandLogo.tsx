interface BrandLogoProps {
  size?: number;
  showText?: boolean;
  subtitle?: string;
  inverted?: boolean;
  className?: string;
}

/**
 * Official monochrome black-and-white ScholarKnap brand mark matching public/favicon.svg:
 * geometric mortarboard diamond above stacked 0/1 knapsack packing blocks.
 */
export function BrandLogo({
  size = 28,
  showText = true,
  subtitle,
  inverted = false,
  className = '',
}: BrandLogoProps) {
  const inkCls = inverted ? 'text-white' : 'text-[var(--ui-ink)]';
  const tileFill = inverted ? '#ffffff' : 'var(--ui-ink)';
  const glyphFill = inverted ? '#09090b' : 'var(--ui-bg)';
  const tileStroke = inverted ? 'rgba(255,255,255,0.25)' : 'var(--ui-border)';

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
        <rect x="4" y="4" width="56" height="56" rx="12" fill={tileFill} stroke={tileStroke} strokeWidth="1.5" />
        {/* Geometric graduation diamond */}
        <polygon points="32,14 48,22.5 32,31 16,22.5" fill={glyphFill} />
        {/* Stacked 0/1 knapsack packing blocks */}
        <rect x="19" y="34" width="16" height="6.5" rx="1.5" fill={glyphFill} />
        <rect x="37.5" y="34" width="7.5" height="6.5" rx="1.5" fill={glyphFill} fillOpacity="0.42" />
        <rect x="19" y="43" width="26" height="6.5" rx="1.5" fill={glyphFill} />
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
