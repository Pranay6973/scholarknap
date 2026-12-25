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
        <rect x="0" y="0" width="64" height="64" rx="11" fill={tileFill} />
        <rect x="1" y="1" width="62" height="62" rx="10" stroke={tileStroke} strokeWidth="2" />
        {/* Geometric graduation diamond */}
        <polygon points="32,7 57,21 32,35 7,21" fill={glyphFill} />
        {/* Stacked 0/1 knapsack packing blocks */}
        <rect x="11" y="38.5" width="26.5" height="8.5" rx="2" fill={glyphFill} />
        <rect x="40.5" y="38.5" width="12.5" height="8.5" rx="2" fill={glyphFill} fillOpacity="0.42" />
        <rect x="11" y="50" width="42" height="8.5" rx="2" fill={glyphFill} />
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
