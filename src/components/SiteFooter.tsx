import { BrandLogo } from '@/components/BrandLogo';
import { GitHubLink } from '@/components/GitHubLink';
import { useTheme } from '@/lib/theme';

interface FooterLink {
  label: string;
  onClick?: () => void;
  href?: string;
}

interface SiteFooterProps {
  mode: 'public' | 'app';
  onNavigate?: (target: string) => void;
}

export function SiteFooter({ mode, onNavigate }: SiteFooterProps) {
  const { isDark } = useTheme();

  const productLinks: FooterLink[] =
    mode === 'public'
      ? [
          { label: 'Overview', href: '#top' },
          { label: 'Core Modules', href: '#modules' },
          { label: 'Workflow Engine', href: '#workflow' },
          { label: 'Architecture', href: '#architecture' },
          { label: 'Create Account', onClick: () => onNavigate?.('signup') },
          { label: 'Log In', onClick: () => onNavigate?.('login') },
        ]
      : [
          { label: 'Planner', onClick: () => onNavigate?.('planner') },
          { label: 'Knapsack Lab', onClick: () => onNavigate?.('knapsack') },
          { label: 'Compare Offers', onClick: () => onNavigate?.('compare') },
          { label: 'Appeal & Share', onClick: () => onNavigate?.('appeal') },
          { label: 'Activity Log', onClick: () => onNavigate?.('activity') },
        ];

  const engineLinks: FooterLink[] = [
    { label: 'GradBuddy Plan API', href: 'https://plan.gradbuddy.io/health' },
    { label: '0/1 Knapsack DP', href: '#modules' },
    { label: 'Monte Carlo Sim', href: '#modules' },
    { label: 'RFC-5545 .ics Export', href: '#modules' },
    { label: 'Formula-Safe CSV', href: '#modules' },
  ];

  const securityLinks: FooterLink[] = [
    { label: 'PBKDF2-SHA256 (600k)' },
    { label: 'Zero Mock Data' },
    { label: 'No Central Admin DB' },
    { label: 'Zero Tracking Cookies' },
    { label: 'Cosmo Hacks 2026' },
  ];

  const renderItem = (item: FooterLink) => {
    if (item.onClick) {
      return (
        <button
          type="button"
          onClick={item.onClick}
          className="hover:text-[var(--ui-ink)] transition-colors cursor-pointer text-left"
        >
          {item.label}
        </button>
      );
    }
    if (item.href) {
      const external = item.href.startsWith('http');
      return (
        <a
          href={item.href}
          target={external ? '_blank' : undefined}
          rel={external ? 'noreferrer noopener' : undefined}
          className="hover:text-[var(--ui-ink)] transition-colors"
        >
          {item.label}
        </a>
      );
    }
    return <span className="text-[var(--ui-muted)]">{item.label}</span>;
  };

  return (
    <footer
      className="relative mt-auto overflow-hidden border-t border-[var(--ui-border)] pt-14 text-[var(--ui-muted)] transition-colors duration-200"
      style={{
        background: isDark
          ? 'radial-gradient(60% 90% at 50% 0%, rgba(255, 255, 255, 0.08), transparent 70%), #09090b'
          : '#ffffff',
      }}
    >
      <div className="relative z-10 w-full px-4 sm:px-6 lg:px-10 xl:px-12">
        <div className="grid grid-cols-1 gap-8 border-b border-dashed border-[var(--ui-border)] pb-10 md:grid-cols-12">
          <div className="md:col-span-5 space-y-3">
            <div className="inline-flex items-center gap-2.5">
              <BrandLogo size={36} inverted={isDark} />
            </div>
            <p className="max-w-xs font-mono text-xs leading-relaxed text-[var(--ui-muted)]">
              Exact 0/1 knapsack scholarship optimization, live GradBuddy HiGHS-WASM planning, and local-first privacy.
            </p>
            <div className="pt-1">
              <GitHubLink variant="footer" />
            </div>
          </div>

          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6 font-mono text-xs">
            <div className="space-y-2.5">
              <div className="text-[10.5px] uppercase tracking-wider text-[var(--ui-faint)]">Product</div>
              <ul className="space-y-2 text-[var(--ui-muted)]">
                {productLinks.map((item) => (
                  <li key={item.label}>{renderItem(item)}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="text-[10.5px] uppercase tracking-wider text-[var(--ui-faint)]">Engines</div>
              <ul className="space-y-2 text-[var(--ui-muted)]">
                {engineLinks.map((item) => (
                  <li key={item.label}>{renderItem(item)}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-2.5">
              <div className="text-[10.5px] uppercase tracking-wider text-[var(--ui-faint)]">Security</div>
              <ul className="space-y-2 text-[var(--ui-muted)]">
                {securityLinks.map((item) => (
                  <li key={item.label}>{renderItem(item)}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-col justify-between gap-2 font-mono text-[11px] text-[var(--ui-faint)] sm:flex-row">
          <span>Built and engineered by Pranay Gupta · Cosmo Hacks 2026 · MIT</span>
          <span>Live Data: plan.gradbuddy.io · Zero Mock Data · Local-First</span>
        </div>
      </div>

      {/* Giant Outlined SVG Watermark */}
      <div className="pointer-events-none mt-8 select-none overflow-hidden px-3">
        <svg aria-hidden="true" viewBox="0 0 1200 185" className="w-full h-auto translate-y-2" fill="none">
          <text
            x="600"
            y="156"
            textAnchor="middle"
            className="font-mono font-semibold"
            fontSize="158"
            letterSpacing="-6"
            stroke={isDark ? 'rgba(255,255,255,0.34)' : 'rgba(0,0,0,0.14)'}
            strokeWidth="1.35"
            fill={isDark ? 'rgba(255,255,255,0.035)' : '#ffffff'}
          >
            ScholarKnap
          </text>
        </svg>
      </div>
    </footer>
  );
}
