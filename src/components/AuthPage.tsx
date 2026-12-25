import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Moon, ShieldCheck, Sun } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { SiteFooter } from '@/components/SiteFooter';
import { registerAccount, signInAccount, type AuthSession } from '@/lib/auth';
import { useTheme } from '@/lib/theme';

interface AuthPageProps {
  initialMode: 'login' | 'signup';
  onAuthenticated: (session: AuthSession) => void;
  onBack: () => void;
}

export function AuthPage({ initialMode, onAuthenticated, onBack }: AuthPageProps) {
  const { isDark, toggleTheme } = useTheme();
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res =
        mode === 'signup'
          ? await registerAccount({ fullName, email, password })
          : await signInAccount({ email, password });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthenticated(res.session);
    } catch {
      setError('Authentication failed on this browser. Please ensure Web Crypto is enabled.');
    } finally {
      setSubmitting(false);
    }
  }

  const inputCls =
    'w-full rounded-[2px] border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3.5 py-2.5 font-mono text-xs sm:text-sm text-[var(--ui-ink)] placeholder:text-[var(--ui-faint)] outline-none focus:border-[var(--ui-ink)] transition-colors';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ui-bg)] text-[var(--ui-ink)]">
      {/* Top Bar */}
      <header className="h-16 md:h-20 ui-divider-b bg-[var(--ui-bg)]/90 backdrop-blur-md">
        <div className="h-full w-full px-4 sm:px-6 lg:px-10 xl:px-12 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="ui-btn inline-flex items-center gap-1.5 ui-dashed bg-[var(--ui-surface)] px-3 py-1.5 font-mono text-xs text-[var(--ui-ink)] hover:bg-[var(--ui-surface-2)] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>
            <BrandLogo size={22} />
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="ui-btn ui-dashed flex h-9 w-9 items-center justify-center bg-[var(--ui-bg)] text-[var(--ui-ink)] hover:bg-[var(--ui-surface)] cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Centered Architectural Auth Card */}
      <main className="relative flex-1 flex items-center justify-center px-4 py-12">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="ui-hero-bg-layer absolute inset-0" />
          <div className="ui-noise-layer absolute inset-0" />
        </div>

        <div className="relative z-10 w-full max-w-md bg-[var(--ui-surface)] ui-dashed ui-brackets p-6 sm:p-8 space-y-6">
          <div className="border-b border-dashed border-[var(--ui-border)] pb-5 space-y-2.5">
            <div className="flex items-center justify-between font-mono text-[10.5px]">
              <span className="border border-[var(--ui-info-border)] bg-[var(--ui-info-bg)] px-2 py-0.5 text-[var(--ui-info-fg)] uppercase">
                {mode === 'signup' ? 'NEW WORKSPACE' : 'AUTHENTICATE'}
              </span>
              <span className="text-[var(--ui-faint)]">LOCAL-FIRST</span>
            </div>
            <h1 className="font-mono text-xl sm:text-2xl font-semibold text-[var(--ui-ink)] tracking-tight">
              {mode === 'signup' ? 'Create private account' : 'Sign in to ScholarKnap'}
            </h1>
            <p className="text-xs text-[var(--ui-muted)] leading-relaxed">
              {mode === 'signup'
                ? 'Starts completely blank — zero fake offers, zero dummy activity, zero tracking cookies.'
                : 'Access your saved live GradBuddy plans, scholarship stack, and activity timeline.'}
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`ui-btn py-2 font-mono text-xs cursor-pointer ${
                mode === 'signup'
                  ? 'bg-[var(--ui-btn-bg)] text-[var(--ui-btn-fg)] font-semibold'
                  : 'ui-dashed bg-[var(--ui-bg)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`ui-btn py-2 font-mono text-xs cursor-pointer ${
                mode === 'login'
                  ? 'bg-[var(--ui-btn-bg)] text-[var(--ui-btn-fg)] font-semibold'
                  : 'ui-dashed bg-[var(--ui-bg)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]'
              }`}
            >
              Log In
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="block font-mono text-[10.5px] uppercase tracking-wider text-[var(--ui-muted)] mb-1.5">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Maya Patel"
                  className={inputCls}
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block font-mono text-[10.5px] uppercase tracking-wider text-[var(--ui-muted)] mb-1.5">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@school.edu"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block font-mono text-[10.5px] uppercase tracking-wider text-[var(--ui-muted)] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'Minimum 8 characters' : 'Enter your password'}
                  className={`${inputCls} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ui-faint)] hover:text-[var(--ui-ink)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 font-mono text-xs text-rose-600 dark:text-rose-300"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="ui-btn w-full inline-flex items-center justify-center gap-2 rounded-[2px] bg-[var(--ui-btn-bg)] px-4 py-3 font-mono text-xs font-semibold text-[var(--ui-btn-fg)] hover:bg-[var(--ui-btn-hover)] disabled:opacity-60 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>
                {submitting
                  ? 'Securing…'
                  : mode === 'signup'
                    ? 'Create Private Account'
                    : 'Sign In'}
              </span>
            </button>
          </form>

          <div className="flex items-start gap-2.5 ui-dashed bg-[var(--ui-bg)] p-3 font-mono text-[10.5px] leading-relaxed text-[var(--ui-muted)]">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              Local-first Web Crypto <strong className="text-[var(--ui-ink)]">PBKDF2-SHA256</strong> (600,000 iterations).
              Credentials and financial inputs never leave your browser.
            </span>
          </div>
        </div>
      </main>

      <SiteFooter mode="public" onNavigate={(target) => setMode(target === 'login' ? 'login' : 'signup')} />
    </div>
  );
}
