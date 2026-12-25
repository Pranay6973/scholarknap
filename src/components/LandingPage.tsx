import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Calculator,
  CalendarClock,
  Check,
  ChevronDown,
  Copy,
  FileText,
  Home,
  Layers,
  Lock,
  Menu,
  Scale,
  ShieldCheck,
  Terminal,
  Zap,
} from 'lucide-react';
import { AppShellSidebar, type SidebarNavGroup } from '@/components/AppShellSidebar';
import { BrandLogo } from '@/components/BrandLogo';
import { GitHubLink } from '@/components/GitHubLink';
import { SiteFooter } from '@/components/SiteFooter';
import { ThemeToggle } from '@/components/ThemeToggle';

interface LandingPageProps {
  apiStatus: 'checking' | 'live' | 'offline';
  onGoAuth: (mode: 'signup' | 'login') => void;
}

const PREVIEW_TABS = [
  {
    id: 'planner',
    label: 'Planner',
    dot: '#118d4f',
    title: 'GradBuddy Live Cost Engine',
    meta: 'plan.gradbuddy.io · HiGHS-WASM',
    tag: 'VERIFIED API',
    swatches: ['#08090a', '#0f1012', '#118d4f', '#38bdf8', '#fafafa'],
    lines: [
      'GET  /v1/colleges?search=...',
      'GET  /v1/colleges/{unit_id}/majors',
      'POST /v1/plan  { fill_defaults: true }',
      '→ grants preserved, signed URL returned',
    ],
  },
  {
    id: 'knapsack',
    label: 'Knapsack',
    dot: '#5e6ad2',
    title: 'Exact 0/1 Knapsack Solver',
    meta: 'dp[i][w] · 0.5h integer steps',
    tag: 'O(N × W) DP',
    swatches: ['#08090a', '#18181b', '#5e6ad2', '#828fff', '#fafafa'],
    lines: [
      'w_i = round(effort_hours * 2)',
      'v_i = annual_amount * yrs * p_win^α',
      'dp[i][w] = max(skip, v_i + dp[i-1][w-w_i])',
      '→ Pareto frontier + lock/exclude',
    ],
  },
  {
    id: 'montecarlo',
    label: 'Monte Carlo',
    dot: '#533afd',
    title: '500-Trial Repayment Fan',
    meta: 'Mulberry32 PRNG · Box-Muller',
    tag: 'P10 / P50 / P90',
    swatches: ['#08090a', '#0f172a', '#533afd', '#00d4ff', '#fafafa'],
    lines: [
      'salary_t ~ Normal(μ_major, σ_drift)',
      'rate_t   ~ clamp(base + shock, 3%, 14%)',
      'dti_pct  = monthly_pmt / monthly_income',
      '→ 10% CFPB & 20% comfort odds',
    ],
  },
] as const;

const MODULE_CARDS = [
  {
    id: 'gradbuddy',
    version: 'v1.0 · live api',
    status: 'LIVE',
    dot: '#118d4f',
    title: 'GradBuddy Live Cost Planner',
    desc: 'Searches real U.S. institutions and projected major salaries directly from plan.gradbuddy.io with two-step grant preservation.',
    fonts: 'HiGHS-WASM + Signed URL',
    swatches: ['#08090a', '#0f1012', '#4dea9c', '#118d4f', '#fafafa'],
    icon: Scale,
    previewLabel: 'TWO-STEP GRANT PRESERVATION',
    previewRows: ['1. Baseline call → capture grants', '2. Append awards → solve net loan'],
  },
  {
    id: 'knapsack',
    version: 'v1.0 · exact dp',
    status: 'SOLVER',
    dot: '#5e6ad2',
    title: '0/1 Knapsack Lab & Math',
    desc: 'Pack your real scholarship list inside your weekly essay budget using exact dynamic programming, risk modes, and lock/exclude toggles.',
    fonts: '0.5h Grid + Pareto Frontier',
    swatches: ['#08090a', '#18181b', '#828fff', '#5e6ad2', '#fafafa'],
    icon: Calculator,
    previewLabel: 'MAX EXPECTED $/HOUR',
    previewRows: ['Cap: 200 items · O(N × W)', 'Risk: Conservative / Balanced / Upside'],
  },
  {
    id: 'compare',
    version: 'v1.0 · 4-way',
    status: 'COMPARE',
    dot: '#533afd',
    title: 'Multi-Offer Flip Comparator',
    desc: 'Save up to 4 real GradBuddy offers and inspect net 4-year cost, grants, stacked EV, and Federal vs. Private loan mix side-by-side.',
    fonts: 'Recharts + Flip Matrix',
    swatches: ['#08090a', '#0f172a', '#00d4ff', '#533afd', '#fafafa'],
    icon: Layers,
    previewLabel: 'HEAD-TO-HEAD OFFERS',
    previewRows: ['Up to 4 live API snapshots', 'Highlights lowest net borrowed'],
  },
  {
    id: 'exports',
    version: 'v1.0 · rfc-5545',
    status: 'EXPORT',
    dot: '#d97757',
    title: 'Calendar .ics & Safe CSV',
    desc: 'Import existing scholarships via RFC-4180 CSV (formula-injection hardened) and export deadlines as .ics with 3-day VALARM reminders.',
    fonts: 'RFC-5545 + RFC-4180',
    swatches: ['#08090a', '#18181b', '#d97757', '#6a9bcc', '#fafafa'],
    icon: CalendarClock,
    previewLabel: 'DEADLINE AUTOMATION',
    previewRows: ['Export deadlines → Google/Apple Cal', 'CSV import neutralizes = + - @ cells'],
  },
  {
    id: 'appeal',
    version: 'v1.0 · zero-pii',
    status: 'STUDIO',
    dot: '#0070f3',
    title: 'Appeal Letter & Share Studio',
    desc: 'Generate tailored financial aid appeal letters from your live cost gap and share #plan= links that exclude household income by default.',
    fonts: 'Zod Validated Hash',
    swatches: ['#08090a', '#111215', '#50e3c2', '#0070f3', '#fafafa'],
    icon: FileText,
    previewLabel: 'PRIVACY-FIRST SHARING',
    previewRows: ['Tailored aid reconsideration draft', 'Income excluded from share hash'],
  },
  {
    id: 'security',
    version: 'v1.0 · owasp',
    status: 'LOCAL',
    dot: '#10b981',
    title: 'Local-First Security Audit',
    desc: 'Zero backend database storing student income. Salted Web Crypto PBKDF2-SHA256 (600,000 iterations), strict CSP, and self-service wipe.',
    fonts: 'Web Crypto + Zod v4',
    swatches: ['#08090a', '#18181b', '#10b981', '#38bdf8', '#fafafa'],
    icon: ShieldCheck,
    previewLabel: 'NO CENTRAL ADMIN DB',
    previewRows: ['PBKDF2-SHA256 · 600,000 iters', 'Prototype-safe JSON + strict CSP'],
  },
] as const;

const WORKFLOW_MODES = [
  {
    id: 'hs',
    label: 'High School Senior',
    summary: 'Plan early decisions, compare net cost across target universities, and prioritize high-EV local scholarships before deadlines.',
    steps: [
      'Sign up locally with PBKDF2-SHA256 encryption — zero fake numbers loaded.',
      'Search live U.S. colleges & majors via GradBuddy Plan API.',
      'Import or add real local/merit awards and lock must-apply essays.',
      'Export deadline calendar (.ics) with 3-day VALARM reminders.',
    ],
    spec: 'Division: Middle / High School · Track: GradBuddy',
  },
  {
    id: 'college',
    label: 'Current Undergrad',
    summary: 'Optimize renewal awards, evaluate off-campus housing savings, stress-test repayment via Monte Carlo, and draft an aid appeal.',
    steps: [
      'Select your enrolled institution and real housing/budget profile.',
      'Run live HiGHS-WASM calculation preserving institutional grants.',
      'Compare 2+2 transfer or housing scenarios side-by-side in Compare.',
      'Draft a tailored reconsideration letter from your real cost gap.',
    ],
    spec: 'Division: College / University · Engine: highs-wasm',
  },
  {
    id: 'counselor',
    label: 'Counselor / Family',
    summary: 'Review a student’s scholarship plan via a zero-PII #plan= share link without exposing family income or passwords.',
    steps: [
      'Student generates a Zod-validated share link from Appeal & Share.',
      'Sensitive household income stays excluded by default.',
      'Review expected value per hour across packed vs. skipped awards.',
      'Verify official signed plan link directly on plan.gradbuddy.io.',
    ],
    spec: 'Sharing: Client Hash · Zero Server Telemetry',
  },
] as const;

const CLI_SNIPPETS = [
  { label: 'Health Check', cmd: 'curl -s https://plan.gradbuddy.io/health' },
  { label: 'Clone & Run', cmd: 'npm install && npm run dev' },
  { label: 'Run Tests', cmd: 'npm test && npm run typecheck' },
] as const;

const HERO_LINE_1 = 'College funding with math.';
const HERO_LINE_2 = 'Pack every hour, cut debt.';
const TOTAL_HERO_CHARS = HERO_LINE_1.length + HERO_LINE_2.length;

export function LandingPage({ apiStatus, onGoAuth }: LandingPageProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [typedCount, setTypedCount] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return TOTAL_HERO_CHARS;
    }
    return 0;
  });

  useEffect(() => {
    if (typedCount >= TOTAL_HERO_CHARS) return;
    const isLinePause = typedCount === HERO_LINE_1.length;
    const timer = window.setTimeout(
      () => setTypedCount((c) => Math.min(TOTAL_HERO_CHARS, c + 1)),
      isLinePause ? 260 : 38
    );
    return () => window.clearTimeout(timer);
  }, [typedCount]);

  const line1Text = HERO_LINE_1.slice(0, Math.min(typedCount, HERO_LINE_1.length));
  const line2Text =
    typedCount > HERO_LINE_1.length
      ? HERO_LINE_2.slice(0, typedCount - HERO_LINE_1.length)
      : '';
  const typingLine1 = typedCount < HERO_LINE_1.length;
  const typingDone = typedCount >= TOTAL_HERO_CHARS;
  const [activePreview, setActivePreview] = useState<(typeof PREVIEW_TABS)[number]['id']>('planner');
  const [activeWorkflow, setActiveWorkflow] = useState<(typeof WORKFLOW_MODES)[number]['id']>('hs');
  const [snippetIdx, setSnippetIdx] = useState(0);
  const [snippetMenuOpen, setSnippetMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const preview = PREVIEW_TABS.find((t) => t.id === activePreview) ?? PREVIEW_TABS[0];
  const workflow = WORKFLOW_MODES.find((w) => w.id === activeWorkflow) ?? WORKFLOW_MODES[0];
  const currentSnippet = CLI_SNIPPETS[snippetIdx] ?? CLI_SNIPPETS[0];

  function copyCommand() {
    navigator.clipboard?.writeText(currentSnippet.cmd).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  function jumpTo(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }

  const sidebarGroups: SidebarNavGroup[] = [
    {
      label: 'Explore',
      items: [
        { id: 'overview', label: 'Overview', icon: <Home className="h-4 w-4" />, active: true, onClick: () => jumpTo('top') },
        { id: 'modules', label: 'Core Modules', icon: <Layers className="h-4 w-4" />, badge: 6, onClick: () => jumpTo('modules') },
      ],
    },
    {
      label: 'Engine',
      items: [
        { id: 'planner', label: 'GradBuddy API', icon: <Scale className="h-4 w-4" />, onClick: () => { setActivePreview('planner'); jumpTo('top'); } },
        { id: 'knapsack', label: '0/1 Knapsack', icon: <Calculator className="h-4 w-4" />, onClick: () => { setActivePreview('knapsack'); jumpTo('top'); } },
        { id: 'workflow', label: 'Workflow Matrix', icon: <Zap className="h-4 w-4" />, onClick: () => jumpTo('workflow') },
        { id: 'security', label: 'Local Security', icon: <ShieldCheck className="h-4 w-4" />, onClick: () => jumpTo('architecture') },
      ],
    },
    {
      label: 'Account',
      items: [
        { id: 'login', label: 'Sign In', icon: <Lock className="h-4 w-4" />, onClick: () => onGoAuth('login') },
        { id: 'signup', label: 'Create Account', icon: <Terminal className="h-4 w-4" />, onClick: () => onGoAuth('signup') },
      ],
    },
  ];

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[var(--ui-bg)] text-[var(--ui-ink)]">
      <AppShellSidebar
        groups={sidebarGroups}
        onLogoClick={() => jumpTo('top')}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Content shifted right by sidebar width on desktop */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-[var(--ui-sidebar-w)] transition-[padding-left] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] min-w-0">
        {/* Fixed Top Header */}
        <header className="fixed top-0 left-0 lg:left-[var(--ui-sidebar-w)] right-0 z-30 h-16 md:h-20 ui-divider-b bg-[var(--ui-bg)]/90 backdrop-blur-md transition-[left,background-color,border-color] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)]">
          <div className="flex h-full w-full items-center justify-between px-4 sm:px-6 lg:px-10 xl:px-12">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex lg:hidden items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileOpen(true)}
                  aria-label="Open navigation sidebar"
                  className="inline-flex h-9 w-9 items-center justify-center ui-dashed bg-[var(--ui-bg)] text-[var(--ui-ink)] hover:bg-[var(--ui-surface)] transition-colors cursor-pointer"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <BrandLogo size={32} />
              </div>

              <div className="hidden lg:flex items-center gap-2 font-mono text-xs">
                <span className="inline-flex items-center gap-1.5 ui-dashed bg-[var(--ui-surface)] px-2.5 py-1 text-[var(--ui-muted)]">
                  <span className="text-[var(--ui-ink)] font-medium">ScholarKnap</span>
                  <span className="text-[var(--ui-faint)]">/</span>
                  <span className="text-[var(--ui-ink)]">Overview</span>
                </span>
                <span className="inline-flex items-center gap-1.5 border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1 text-[11px] text-[var(--ui-muted)]">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      apiStatus === 'live'
                        ? 'bg-emerald-400'
                        : apiStatus === 'checking'
                          ? 'bg-amber-400 animate-pulse'
                          : 'bg-rose-400'
                    }`}
                  />
                  <span>
                    {apiStatus === 'live'
                      ? 'GradBuddy Live'
                      : apiStatus === 'checking'
                        ? 'Checking API'
                        : 'API Offline'}
                  </span>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <a
                href="https://plan.gradbuddy.io/health"
                target="_blank"
                rel="noreferrer noopener"
                className="ui-btn hidden sm:inline-flex h-9 shrink-0 items-center justify-center gap-1.5 ui-dashed bg-[var(--ui-bg)] px-2.5 font-mono text-xs text-[var(--ui-ink)] hover:bg-[var(--ui-surface)]"
              >
                <Activity className="h-3.5 w-3.5" />
                <span>API Status</span>
              </a>

              <GitHubLink />
              <ThemeToggle />

              <button
                type="button"
                onClick={() => onGoAuth('login')}
                className="hidden sm:inline-flex h-9 items-center whitespace-nowrap ui-dashed bg-[var(--ui-bg)] px-3.5 font-mono text-xs text-[var(--ui-ink)] hover:bg-[var(--ui-surface)] transition-colors cursor-pointer"
              >
                Sign in
              </button>

              <button
                type="button"
                onClick={() => onGoAuth('signup')}
                className="ui-btn inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-[2px] bg-[var(--ui-btn-bg)] px-3 sm:px-3.5 font-mono text-xs font-medium text-[var(--ui-btn-fg)] hover:bg-[var(--ui-btn-hover)] cursor-pointer"
              >
                <span>Sign up</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1">
          {/* HERO SECTION */}
          <section className="relative overflow-hidden ui-divider-b bg-[var(--ui-bg)] pt-16 pb-12 sm:pb-16 md:pt-20">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="ui-hero-bg-layer absolute inset-0" />
              <div className="ui-noise-layer absolute inset-0" />
              <div
                className="absolute inset-x-0 top-0 h-[60%] opacity-60 dark:opacity-100"
                style={{
                  background: 'radial-gradient(55% 75% at 72% 20%, rgba(56, 189, 248, 0.14), transparent 72%)',
                }}
              />
            </div>

            {/* Announcement Strip */}
            <div className="relative z-10 px-4 lg:px-0">
              <div className="mx-auto flex w-fit max-w-full items-start gap-2 border border-[var(--ui-border-subtle)] bg-[var(--ui-info-bg)] px-3 py-1.5 text-[11px] font-mono leading-4 text-[var(--ui-muted)] lg:w-full lg:justify-center lg:border-x-0 lg:py-1">
                <span className="shrink-0 bg-[var(--ui-warn-bg)] px-1 text-[10px] font-semibold text-[var(--ui-warn-fg)]">
                  LIVE
                </span>
                <p>
                  Built for{' '}
                  <a
                    href="https://cosmohacks.com/"
                    target="_blank"
                    rel="noreferrer noopener"
                    className="font-semibold text-[var(--ui-info-fg)] hover:underline underline-offset-2"
                  >
                    Cosmo Hacks 2026
                  </a>{' '}
                  · Powered by the live{' '}
                  <a
                    href="https://plan.gradbuddy.io/"
                    target="_blank"
                    rel="noreferrer noopener"
                    className="font-semibold text-[var(--ui-ink)] hover:underline underline-offset-2"
                  >
                    GradBuddy Plan API
                  </a>{' '}
                  with zero mock data and local-first privacy.
                </p>
              </div>
            </div>

            <div className="relative z-10 w-full px-4 pt-8 sm:px-6 sm:pt-10 lg:px-10 xl:px-12">
              <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
                {/* Hero Left Column */}
                <div className="lg:col-span-7 space-y-6">
                  <div className="inline-flex flex-wrap items-center gap-2.5 border border-[var(--ui-border)] bg-[var(--ui-surface)]/90 px-3 py-1.5 font-mono text-[11px] sm:text-xs text-[var(--ui-ink)]">
                    <span className="text-[var(--ui-info-fg)] font-medium">100% Free &amp; Local-First</span>
                    <span className="text-[var(--ui-faint)]">·</span>
                    <span>Zero Mock Data</span>
                    <span className="text-[var(--ui-faint)]">·</span>
                    <span>GradBuddy API</span>
                  </div>

                  <h1
                    aria-label={`${HERO_LINE_1} ${HERO_LINE_2}`}
                    className="flex flex-col items-start gap-2 font-mono text-[26px] font-semibold tracking-[-0.03em] sm:text-[40px] xl:text-[48px] leading-[1.15] text-[var(--ui-ink)]"
                  >
                    <span className="min-h-[1.15em]" aria-hidden="true">
                      {typingDone ? (
                        <>
                          College funding with{' '}
                          <span className="sk-underline-emerald">math.</span>
                        </>
                      ) : (
                        <>
                          {line1Text}
                          {typingLine1 && <span className="sk-type-cursor" />}
                        </>
                      )}
                    </span>
                    <span className="min-h-[1.15em]" aria-hidden="true">
                      {typingDone ? (
                        <>
                          Pack every hour,{' '}
                          <span className="sk-underline-sky">cut debt.</span>
                        </>
                      ) : (
                        <>
                          {line2Text}
                          {!typingLine1 && <span className="sk-type-cursor" />}
                        </>
                      )}
                    </span>
                  </h1>

                  <p className="max-w-xl text-sm sm:text-base leading-relaxed text-[var(--ui-muted)]">
                    <span className="sk-underline-sky text-[var(--ui-ink)] font-medium">
                      Exact 0/1 knapsack scholarship optimization
                    </span>
                    , live U.S. cost projections from{' '}
                    <code className="font-mono text-[13px] text-[var(--ui-ink)] sk-underline-emerald">
                      plan.gradbuddy.io
                    </code>
                    , and{' '}
                    <span className="sk-underline-violet text-[var(--ui-ink)] font-medium">
                      500-trial Monte Carlo payoff curves
                    </span>{' '}
                    —{' '}
                    <span className="sk-underline-amber text-[var(--ui-ink)] font-medium">
                      private to your browser with zero tracking
                    </span>
                    .
                  </p>

                  <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => onGoAuth('signup')}
                      className="ui-btn inline-flex items-center justify-center gap-2 bg-[var(--ui-btn-bg)] px-4 sm:px-5 py-2.5 font-mono text-xs font-semibold text-[var(--ui-btn-fg)] hover:bg-[var(--ui-btn-hover)] cursor-pointer"
                    >
                      <span>Create Free Workspace</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onGoAuth('login')}
                      className="ui-btn inline-flex items-center justify-center gap-1.5 border border-[#28487d] bg-[#14284b] px-4 py-2.5 font-mono text-xs font-medium text-white hover:bg-[#1b3563] cursor-pointer"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>Sign In</span>
                    </button>
                  </div>

                  {/* Interactive Terminal Verification Command */}
                  <div className="relative max-w-xl">
                    <div className="flex items-stretch border border-dashed border-[var(--ui-border)] bg-[var(--ui-code-bg)]">
                      <button
                        type="button"
                        onClick={copyCommand}
                        className="flex min-w-0 flex-1 items-center justify-between gap-3 px-3.5 py-2.5 text-left font-mono text-xs text-white hover:bg-white/5 cursor-pointer"
                      >
                        <span className="truncate">
                          <span className="text-sky-400 mr-2">$</span>
                          {currentSnippet.cmd}
                        </span>
                        {copied ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400 text-[10.5px] shrink-0">
                            <Check className="h-3.5 w-3.5" />
                            <span>Copied</span>
                          </span>
                        ) : (
                          <Copy className="h-3.5 w-3.5 shrink-0 text-zinc-300" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSnippetMenuOpen((v) => !v)}
                        aria-label="Switch verification command"
                        aria-expanded={snippetMenuOpen}
                        className="inline-flex shrink-0 items-center gap-1.5 border-l border-dashed border-white/25 px-3 font-mono text-[11px] text-zinc-200 hover:bg-white/10 cursor-pointer"
                      >
                        <span>{currentSnippet.label}</span>
                        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${snippetMenuOpen ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                    {snippetMenuOpen && (
                      <div className="absolute right-0 mt-1 w-44 border border-dashed border-[var(--ui-border)] bg-[var(--ui-surface)] p-1 z-20 shadow-lg">
                        {CLI_SNIPPETS.map((s, idx) => (
                          <button
                            key={s.label}
                            type="button"
                            onClick={() => {
                              setSnippetIdx(idx);
                              setSnippetMenuOpen(false);
                            }}
                            className={`w-full text-left px-2.5 py-1.5 font-mono text-[11px] cursor-pointer ${
                              idx === snippetIdx
                                ? 'bg-[var(--ui-btn-bg)] text-[var(--ui-btn-fg)]'
                                : 'text-[var(--ui-muted)] hover:bg-[var(--ui-surface-2)] hover:text-[var(--ui-ink)]'
                            }`}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 font-mono text-[11px] text-[var(--ui-muted)]">
                    <div className="flex items-center gap-2">
                      <span className="text-[var(--ui-faint)]">ENGINES</span>
                      <span className="border border-[var(--ui-border)] bg-[var(--ui-surface)] px-1.5 py-0.5 text-[var(--ui-ink)]">HiGHS-WASM</span>
                      <span className="border border-[var(--ui-border)] bg-[var(--ui-surface)] px-1.5 py-0.5 text-[var(--ui-ink)]">0/1 DP</span>
                      <span className="border border-[var(--ui-border)] bg-[var(--ui-surface)] px-1.5 py-0.5 text-[var(--ui-ink)]">PBKDF2 600k</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span><strong className="text-[var(--ui-ink)]">17/17</strong> Tests</span>
                      <span className="text-[var(--ui-faint)]">·</span>
                      <span><strong className="text-[var(--ui-ink)]">0</strong> Trackers</span>
                    </div>
                  </div>
                </div>

                {/* Hero Right Interactive Architecture Card */}
                <div className="lg:col-span-5">
                  <div className="border border-dashed border-[var(--ui-border)] bg-[var(--ui-surface)] p-3.5 sm:p-4 space-y-3.5">
                    <div className="flex items-center justify-between gap-2 border-b border-dashed border-[var(--ui-border)] pb-3">
                      <div className="flex flex-wrap gap-1.5">
                        {PREVIEW_TABS.map((t) => {
                          const active = t.id === activePreview;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => setActivePreview(t.id)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[var(--ui-btn-bg)] text-[var(--ui-btn-fg)] font-semibold'
                                  : 'border border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-muted)] hover:bg-[var(--ui-surface-2)] hover:text-[var(--ui-ink)]'
                              }`}
                            >
                              <span
                                className="h-2 w-2 rounded-full shrink-0"
                                style={{ backgroundColor: t.dot }}
                              />
                              <span>{t.label}</span>
                            </button>
                          );
                        })}
                      </div>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ui-faint)]">
                        {preview.tag}
                      </span>
                    </div>

                    {/* Crisp Terminal Blueprint Box (zero fake student data) */}
                    <div className="border border-[var(--ui-border)] bg-[var(--ui-code-bg)] text-zinc-100 overflow-hidden">
                      <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 font-mono text-[10px] text-zinc-400">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
                          <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
                          <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
                          <span className="ml-1">{preview.id}.engine.ts</span>
                        </span>
                        <span className="text-sky-400">LIVE SPEC</span>
                      </div>
                      {preview.id === 'planner' ? (
                        <img
                          src="/live-spec.jpg"
                          alt="Live Spec: GET /v1/colleges?search=..., GET /v1/colleges/{unit_id}/majors, POST /v1/plan { fill_defaults: true } — grants preserved, signed URL returned"
                          className="block w-full h-auto object-cover"
                        />
                      ) : (
                        <div className="p-4 font-mono text-[11.5px] leading-6 space-y-1 min-h-[152px] flex flex-col justify-center">
                          {preview.lines.map((line, i) => (
                            <div
                              key={line}
                              className={i === preview.lines.length - 1 ? 'text-emerald-400 font-medium' : 'text-zinc-200'}
                            >
                              {line}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-[var(--ui-border)] pt-3">
                      <div className="space-y-1">
                        <div className="font-mono text-xs font-medium text-[var(--ui-ink)]">
                          {preview.title}
                        </div>
                        <div className="font-mono text-[10.5px] text-[var(--ui-muted)]">
                          {preview.meta}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {preview.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="h-4 w-4 border border-[var(--ui-border)]"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
                      <button
                        type="button"
                        onClick={() => onGoAuth('signup')}
                        className="ui-btn inline-flex items-center justify-center gap-1 bg-[var(--ui-btn-bg)] px-2.5 py-1.5 font-medium text-[var(--ui-btn-fg)] hover:bg-[var(--ui-btn-hover)] cursor-pointer"
                      >
                        <span>Launch</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onGoAuth('login')}
                        className="ui-btn inline-flex items-center justify-center gap-1 border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-[var(--ui-ink)] hover:bg-[var(--ui-surface-2)] cursor-pointer"
                      >
                        <span>Sign In</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpTo('modules')}
                        className="ui-btn inline-flex items-center justify-center gap-1 border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-[var(--ui-ink)] hover:bg-[var(--ui-surface-2)] cursor-pointer"
                      >
                        <span>Modules</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* CORE MODULES GRID (dashed + corner-bracket cards) */}
          <section id="modules" className="relative overflow-hidden py-14 lg:py-20 ui-divider-b">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div className="ui-mesh-band absolute inset-0" />
              <div className="ui-noise-layer absolute inset-0" />
            </div>

            <div className="relative z-10 w-full px-4 sm:px-6 lg:px-10 xl:px-12">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 border border-[var(--ui-info-border)] bg-[var(--ui-surface)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--ui-ink)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-500 dark:bg-sky-400" />
                    Core System Modules
                  </span>
                  <h2 className="mt-3 font-mono text-2xl font-medium text-[var(--ui-ink)] sm:text-3xl">
                    Production funding tools, zero fake data
                  </h2>
                </div>
                <span className="font-mono text-xs text-[var(--ui-faint)]">
                  6 integrated modules · starts blank on signup
                </span>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {MODULE_CARDS.map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <article
                      key={mod.id}
                      className="group flex h-full flex-col justify-between bg-[var(--ui-bg)] ui-brackets ui-dashed transition-colors hover:bg-[var(--ui-surface)]/70"
                    >
                      <div className="p-3.5 pb-0">
                        <div className="overflow-hidden border border-[var(--ui-border)] bg-[var(--ui-surface)]">
                          <div className="flex items-center justify-between gap-2 border-b border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1.5">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="h-1.5 w-1.5 rounded-full bg-[var(--ui-border)]" />
                              <span className="h-1.5 w-1.5 rounded-full bg-[var(--ui-border)]" />
                              <span className="h-1.5 w-1.5 rounded-full bg-[var(--ui-border)]" />
                              <span className="ml-1 truncate font-mono text-[10px] text-[var(--ui-muted)]">
                                {mod.version}
                              </span>
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[10px] font-medium text-[var(--ui-ink)]">
                              <span className="h-2 w-2 shrink-0" style={{ backgroundColor: mod.dot }} />
                              <span>{mod.status}</span>
                            </span>
                          </div>
                          <div className="p-3.5 bg-[var(--ui-bg)] space-y-2 min-h-[88px] flex flex-col justify-between font-mono">
                            <div className="flex items-center justify-between text-[9.5px] text-[var(--ui-faint)]">
                              <span>{mod.previewLabel}</span>
                              <Icon className="h-3.5 w-3.5 text-[var(--ui-ink)]" />
                            </div>
                            <div className="space-y-1">
                              {mod.previewRows.map((row) => (
                                <div key={row} className="flex items-center gap-1.5 text-[10.5px] text-[var(--ui-muted)]">
                                  <span className="h-1.5 w-1.5 shrink-0" style={{ backgroundColor: mod.dot }} />
                                  <span className="truncate">{row}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <h3 className="font-mono text-[15px] font-medium leading-snug text-[var(--ui-ink)]">
                            {mod.title}
                          </h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-[var(--ui-muted)]">
                            {mod.desc}
                          </p>
                          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1">
                              {mod.swatches.map((hex) => (
                                <span
                                  key={hex}
                                  className="h-3.5 w-3.5 border border-[var(--ui-border)]"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                            <span className="font-mono text-[10.5px] text-[var(--ui-faint)]">
                              {mod.fonts}
                            </span>
                          </div>
                        </div>

                        <div className="mt-4 pt-3 ui-divider-t">
                          <button
                            type="button"
                            onClick={() => onGoAuth('signup')}
                            className="ui-btn w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 bg-[var(--ui-btn-bg)] px-2.5 py-2 font-mono text-xs font-medium text-[var(--ui-btn-fg)] hover:bg-[var(--ui-btn-hover)] cursor-pointer"
                          >
                            <span>Open in Workspace</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* INTERACTIVE WORKFLOW MATRIX (mirrors reference recommender split box) */}
          <section id="workflow" className="py-12 sm:py-16">
            <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8 items-stretch bg-[var(--ui-bg)] p-4 sm:p-6 lg:p-7 ui-brackets ui-dashed">
                <div className="lg:col-span-5 flex flex-col justify-between space-y-5">
                  <div>
                    <span className="inline-block border border-violet-500/35 bg-violet-500/12 px-2.5 py-1 font-mono text-[11px] font-medium text-violet-500 dark:text-violet-400">
                      Workflow Matrix
                    </span>
                    <h2 className="mt-3 font-mono text-xl sm:text-[26px] font-medium tracking-tight text-[var(--ui-ink)] leading-[1.25]">
                      Choose your path.
                      <br />
                      Solve with real numbers.
                    </h2>
                    <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[var(--ui-muted)]">
                      Every workspace starts completely empty — dashes across KPIs until you pull real college costs or add real scholarships.
                    </p>
                  </div>

                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ui-faint)] mb-2">
                      1. Select your role
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {WORKFLOW_MODES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setActiveWorkflow(m.id)}
                          className={`ui-btn px-3 py-1.5 font-mono text-[11px] sm:text-xs cursor-pointer ${
                            m.id === activeWorkflow
                              ? 'bg-[var(--ui-btn-bg)] text-[var(--ui-btn-fg)] font-medium'
                              : 'ui-dashed text-[var(--ui-muted)] hover:text-[var(--ui-ink)] hover:bg-[var(--ui-surface)]'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7 flex flex-col justify-between bg-[var(--ui-surface)] p-4 sm:p-5 ui-dashed gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--ui-muted)]">
                      Active Blueprint · {workflow.id}
                    </span>
                    <span className="border border-emerald-500/40 bg-emerald-500/12 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                      ZERO MOCK DATA
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-[var(--ui-muted)] leading-relaxed">
                    {workflow.summary}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {workflow.steps.map((step, i) => (
                      <div key={step} className="bg-[var(--ui-bg)] p-3 ui-dashed space-y-1">
                        <div className="font-mono text-[10px] text-[var(--ui-info-fg)]">
                          STEP 0{i + 1}
                        </div>
                        <div className="text-xs text-[var(--ui-ink)] leading-relaxed">{step}</div>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-dashed border-[var(--ui-border)] pt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono text-[11px] text-[var(--ui-faint)]">
                      {workflow.spec}
                    </span>
                    <button
                      type="button"
                      onClick={() => onGoAuth('signup')}
                      className="ui-btn inline-flex items-center gap-1.5 bg-[var(--ui-btn-bg)] px-4 py-2 font-mono text-xs font-medium text-[var(--ui-btn-fg)] hover:bg-[var(--ui-btn-hover)] cursor-pointer"
                    >
                      <span>Start Free Account</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ARCHITECTURE STRIP */}
          <section id="architecture" className="pb-12 sm:pb-16">
            <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12">
              <div className="ui-divider-t mb-12" />
              <div className="max-w-2xl mb-6">
                <span className="inline-flex items-center gap-1.5 border border-[var(--ui-warn-border)] bg-[var(--ui-warn-bg)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--ui-warn-fg)]">
                  Privacy &amp; Security Guarantees
                </span>
                <h2 className="mt-3 font-mono text-2xl font-medium text-[var(--ui-ink)] sm:text-3xl">
                  Built so you own every single byte
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[
                  { tag: 'PBKDF2-SHA256', title: '600,000 Iterations', body: 'Salted Web Crypto key derivation with constant-time verify & auto-upgrade.' },
                  { tag: 'NO ADMIN DB', title: 'Zero Central Server', body: 'No backend database holds family income, email lists, or password hashes.' },
                  { tag: 'ZOD v4 STRICT', title: 'Validated Storage', body: 'All API responses, share hashes, and saved workspaces reject malformed keys.' },
                  { tag: 'CSP LOCKED', title: 'XSS & CSV Hardened', body: 'Strict Content-Security-Policy, RFC-4180 formula neutralization, control-stripped .ics.' },
                ].map((item) => (
                  <div key={item.tag} className="ui-dashed bg-[var(--ui-surface)] p-4 sm:p-5 space-y-2.5">
                    <div className="inline-block bg-[var(--ui-surface-2)] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[var(--ui-ink)]">
                      {item.tag}
                    </div>
                    <h3 className="font-mono text-sm font-medium text-[var(--ui-ink)]">{item.title}</h3>
                    <p className="text-xs leading-relaxed text-[var(--ui-muted)]">{item.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* CONCENTRIC DASHED CTA BAND */}
          <section className="relative overflow-hidden py-10 pb-16 sm:pb-20">
            <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12">
              <div className="relative flex flex-col items-center justify-center px-4 sm:px-6 py-14 sm:py-20">
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                  preserveAspectRatio="none"
                  viewBox="0 0 1092 300"
                  fill="none"
                >
                  {[0, 8, 16, 24, 32].map((inset, idx) => (
                    <path
                      key={inset}
                      d={`M ${inset} 300 L ${inset} ${inset} L ${1092 - inset} ${inset} L ${1092 - inset} 300`}
                      className="cta-dash-mono"
                      strokeOpacity={0.55 - idx * 0.1}
                      strokeWidth="1.2"
                      strokeDasharray="4 4"
                    />
                  ))}
                </svg>

                <span className="relative z-10 inline-flex items-center gap-1.5 border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-wider text-[var(--ui-muted)]">
                  Cosmo Hacks 2026 · GradBuddy Track
                </span>
                <h2 className="relative z-10 mt-5 text-center font-mono text-2xl sm:text-[36px] font-medium tracking-tight text-[var(--ui-ink)]">
                  Launch your real funding workspace.
                </h2>
                <p className="relative z-10 mt-2.5 max-w-xl text-center text-xs sm:text-sm leading-relaxed text-[var(--ui-muted)]">
                  Create a private local account, search any U.S. institution live, and solve your exact scholarship stack in minutes.
                </p>

                <div className="relative z-10 mt-7 flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-3 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => onGoAuth('signup')}
                    className="ui-btn w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 rounded-[2px] bg-[var(--ui-btn-bg)] px-6 py-2.5 font-mono text-xs font-medium text-[var(--ui-btn-fg)] hover:bg-[var(--ui-btn-hover)] cursor-pointer"
                  >
                    <span>Create Free Account</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onGoAuth('login')}
                    className="ui-btn w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 ui-dashed bg-[var(--ui-bg)] px-5 py-2.5 font-mono text-xs text-[var(--ui-ink)] hover:bg-[var(--ui-surface)] cursor-pointer"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Sign In to Existing</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        </main>

        <SiteFooter mode="public" onNavigate={(target) => onGoAuth(target === 'login' ? 'login' : 'signup')} />
      </div>
    </div>
  );
}
