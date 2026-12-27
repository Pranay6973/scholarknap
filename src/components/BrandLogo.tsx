interface BrandLogoProps {
  size?: number;
  showText?: boolean;
  compactOnMobile?: boolean;
  subtitle?: string;
  inverted?: boolean;
  className?: string;
}

/**
 * Official monochrome black-and-white ScholarKnap brand mark matching public/favicon.svg:
 * interlocking geometric S monogram formed by two symmetrical precision-packed slabs.
 */
export function BrandLogo({
  size = 28,
  showText = true,
  compactOnMobile = false,
  subtitle,
  inverted = false,
  className = '',
}: BrandLogoProps) {
  const inkCls = inverted ? 'text-white' : 'text-[var(--ui-ink)]';
  const tileFill = inverted ? '#ffffff' : 'var(--ui-ink)';
  const glyphFill = inverted ? '#000000' : 'var(--ui-bg)';
  const tileStroke = inverted ? 'rgba(255,255,255,0.22)' : 'var(--ui-border)';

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
        <rect x="0" y="0" width="64" height="64" rx="12" fill={tileFill} />
        <rect x="1" y="1" width="62" height="62" rx="11" stroke={tileStroke} strokeWidth="2" />
        {/* Interlocking architectural S monogram */}
        <polygon points="11,10 53,10 45,20 22,20 22,27 32,27 24,37 11,37" fill={glyphFill} />
        <polygon points="53,54 11,54 19,44 42,44 42,37 32,37 40,27 53,27" fill={glyphFill} />
      </svg>

      {showText && (
        <span className={compactOnMobile ? 'hidden sm:block text-left leading-none' : 'text-left leading-none'}>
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
