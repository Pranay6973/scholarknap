import { ArrowRight, Calculator, Lock, Moon, Scale, ShieldCheck, Sparkles, Sun } from 'lucide-react';
import AnimatedContent from '@/components/reactbits/AnimatedContent';
import BlurText from '@/components/reactbits/BlurText';
import BorderGlow from '@/components/reactbits/BorderGlow';
import SpecularButton from '@/components/reactbits/SpecularButton';
import SplitText from '@/components/reactbits/SplitText';
import SpotlightCard from '@/components/reactbits/SpotlightCard';
import StatusMark from '@/components/reactbits/StatusMark';
import { BrandLogo } from '@/components/BrandLogo';
import { useTheme } from '@/lib/theme';

interface LandingPageProps {
  apiStatus: 'checking' | 'live' | 'offline';
  onGoAuth: (mode: 'signup' | 'login') => void;
}

const FEATURES = [
  {
    icon: Calculator,
    title: 'Exact 0/1 Knapsack Solver',
    description:
      'Add the real scholarships you qualify for, set your available essay hours, and let dynamic programming pack the highest expected value stack for your time budget.',
    accent: 'text-teal-600 dark:text-teal-300',
    bg: 'bg-teal-500/12 border-teal-500/25',
  },
  {
    icon: Scale,
    title: 'Live GradBuddy Cost Engine',
    description:
      'Searches real U.S. institutions and projected major salaries directly from plan.gradbuddy.io with two-step grant preservation and signed plan links.',
    accent: 'text-sky-600 dark:text-sky-300',
    bg: 'bg-sky-500/12 border-sky-500/25',
  },
  {
    icon: ShieldCheck,
    title: 'Private, Zero-Mock Workspace',
    description:
      'No trackers, no ads, and zero fake placeholder numbers. Your account uses salted PBKDF2-SHA256 hashing directly in your browser and starts completely blank.',
    accent: 'text-violet-600 dark:text-violet-300',
    bg: 'bg-violet-500/12 border-violet-500/25',
  },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Create your private account',
    desc: 'Sign up locally in seconds — no email tracking or third-party data broker ever sees your finances.',
  },
  {
    num: '02',
    title: 'Select your real college & major',
    desc: 'Pull live tuition, housing, grant estimates, and projected post-grad earnings from the GradBuddy API.',
  },
  {
    num: '03',
    title: 'Add your scholarships & optimize',
    desc: 'Import a CSV or add awards manually to compute your optimal time-to-savings stack and Pareto frontier.',
  },
  {
    num: '04',
    title: 'Compare, appeal & share safely',
    desc: 'Snapshot up to 4 real offers, draft a tailored aid appeal letter, and share non-PII links with counselors.',
  },
];

export function LandingPage({ apiStatus, onGoAuth }: LandingPageProps) {
  const { theme, isDark, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen flex flex-col">
      {/* Sticky Marketing Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/70 bg-white/75 dark:bg-[#05080f]/75 backdrop-blur-xl transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <BrandLogo size={36} subtitle="College Funding Optimizer" />

          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="hidden md:inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-700/70 bg-white/90 dark:bg-slate-950/75 px-3 py-1.5">
              <StatusMark
                status={apiStatus === 'checking' ? 'running' : apiStatus === 'live' ? 'done' : 'failed'}
                doneColor={isDark ? '#2dd4bf' : '#0d9488'}
                errorColor="#d97706"
                size={13}
                strike={false}
                label={
                  <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {apiStatus === 'live'
                      ? 'GradBuddy API Ready'
                      : apiStatus === 'checking'
                        ? 'Checking API…'
                        : 'API Offline'}
                  </span>
                }
              />
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-amber-300 hover:border-teal-500/60 hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-sm"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => onGoAuth('login')}
              className="px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Log in
            </button>

            <SpecularButton
              size="sm"
              tint={isDark ? '#14b8a6' : '#0d9488'}
              tintOpacity={isDark ? 0.34 : 0.94}
              textColor="#ffffff"
              radius={999}
              onClick={() => onGoAuth('signup')}
            >
              Get Started
            </SpecularButton>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-20">
        {/* Hero */}
        <AnimatedContent distance={22} duration={0.65} ease="power3.out">
          <section className="text-center max-w-4xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-600/25 dark:border-teal-400/25 bg-teal-500/10 px-4 py-1.5 text-xs font-mono text-teal-700 dark:text-teal-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Real U.S. College Data · Zero Mock Numbers · Local-First Privacy</span>
            </div>

            <h1 className="font-serif text-5xl sm:text-6xl lg:text-[72px] leading-[1.05] tracking-tight text-slate-900 dark:text-white">
              <SplitText
                text="Plan how to pay for college with math, not guesswork."
                tag="span"
                splitType="words"
                effect="rise"
                duration={0.85}
                delay={35}
                trigger="load"
                textAlign="center"
                className="font-serif text-slate-900 dark:text-white !block w-full"
              />
            </h1>

            <BlurText
              text="ScholarKnap connects directly to the live GradBuddy Plan API, pairs it with an exact 0/1 Knapsack scholarship optimizer and Monte Carlo repayment modeling, and keeps every dollar private to your account."
              className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed justify-center"
              animateBy="words"
              delay={20}
              stepDuration={0.28}
              trigger="load"
            />

            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-3">
              <SpecularButton
                size="md"
                tint={isDark ? '#14b8a6' : '#0d9488'}
                tintOpacity={isDark ? 0.36 : 0.96}
                textColor="#ffffff"
                radius={999}
                onClick={() => onGoAuth('signup')}
              >
                Create Free Account <ArrowRight className="w-4 h-4" />
              </SpecularButton>

              <button
                type="button"
                onClick={() => onGoAuth('login')}
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-900/80 hover:border-teal-500/60 px-6 py-3.5 text-sm font-semibold text-slate-800 dark:text-slate-100 transition-all hover:-translate-y-0.5 cursor-pointer shadow-sm"
              >
                <Lock className="w-4 h-4 text-teal-600 dark:text-teal-300" />
                Sign In to Workspace
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
              Starts completely empty — no pre-loaded fake offers, no dummy activity, and no tracking cookies.
            </p>
          </section>
        </AnimatedContent>

        {/* Core Pillars */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <SpotlightCard
                key={f.title}
                theme={theme}
                className="sk-panel rounded-2xl p-6 sm:p-7 space-y-4 hover:-translate-y-1"
                spotlightColor={isDark ? 'rgba(45, 212, 191, 0.16)' : 'rgba(13, 148, 136, 0.14)'}
              >
                <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${f.bg} ${f.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{f.title}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {f.description}
                </p>
              </SpotlightCard>
            );
          })}
        </section>

        {/* How It Works */}
        <BorderGlow
          glowColor="170 75 48"
          backgroundColor={isDark ? 'rgba(11, 18, 32, 0.92)' : 'rgba(255, 255, 255, 0.96)'}
          borderRadius={24}
          colors={isDark ? ['#2dd4bf', '#38bdf8', '#a78bfa'] : ['#0d9488', '#0284c7', '#6366f1']}
          fillOpacity={isDark ? 0.3 : 0.18}
        >
          <section className="p-8 sm:p-10 space-y-8">
            <div className="max-w-xl">
              <div className="text-xs font-mono uppercase tracking-widest text-teal-600 dark:text-teal-300 mb-2">
                How ScholarKnap Works
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                Built for real student decisions from day one
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {WORKFLOW_STEPS.map((s) => (
                <div
                  key={s.num}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 p-5 space-y-2.5"
                >
                  <div className="text-xs font-mono font-bold text-teal-600 dark:text-teal-300">
                    STEP {s.num}
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">{s.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </section>
        </BorderGlow>

        {/* Bottom CTA */}
        <section className="text-center space-y-4 pb-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Ready to optimize your real education plan?
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto">
            Set up your private workspace in under a minute and run live U.S. cost projections directly against GradBuddy.
          </p>
          <div className="pt-1">
            <SpecularButton
              size="md"
              tint={isDark ? '#14b8a6' : '#0d9488'}
              tintOpacity={isDark ? 0.36 : 0.96}
              textColor="#ffffff"
              radius={999}
              onClick={() => onGoAuth('signup')}
            >
              Launch My Workspace <ArrowRight className="w-4 h-4" />
            </SpecularButton>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 dark:border-slate-800/70 bg-white/70 dark:bg-slate-950/60 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <BrandLogo size={22} />
            <span className="text-slate-400">·</span>
            <span>Cosmo Hacks 2026</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <span>Live Data: plan.gradbuddy.io</span>
            <span>Zero tracking · Local-first encrypted auth</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
