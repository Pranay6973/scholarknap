import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Moon, ShieldCheck, Sun } from 'lucide-react';
import AnimatedContent from '@/components/reactbits/AnimatedContent';
import BorderGlow from '@/components/reactbits/BorderGlow';
import SpecularButton from '@/components/reactbits/SpecularButton';
import { BrandLogo } from '@/components/BrandLogo';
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
    'w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/90 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-teal-500 transition-colors';

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Bar */}
      <header className="px-4 sm:px-6 lg:px-8 h-16 max-w-7xl w-full mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to home
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-amber-300 hover:border-teal-500/60 transition-all cursor-pointer shadow-sm"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      {/* Centered Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <AnimatedContent distance={18} duration={0.45} ease="power2.out">
          <div className="w-full max-w-md">
            <BorderGlow
              glowColor="170 75 48"
              backgroundColor={isDark ? 'rgba(11, 18, 32, 0.96)' : 'rgba(255, 255, 255, 0.98)'}
              borderRadius={24}
              colors={isDark ? ['#2dd4bf', '#38bdf8'] : ['#0d9488', '#0284c7']}
              fillOpacity={isDark ? 0.35 : 0.2}
            >
              <div className="p-7 sm:p-8 space-y-6">
                <div className="text-center space-y-2.5">
                  <div className="flex justify-center">
                    <BrandLogo size={42} showText={false} />
                  </div>
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                    {mode === 'signup' ? 'Create your ScholarKnap account' : 'Welcome back'}
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {mode === 'signup'
                      ? 'Start with a clean, private workspace with zero pre-filled mock data.'
                      : 'Sign in to access your saved plans, scholarships, and activity.'}
                  </p>
                </div>

                {/* Mode Switch */}
                <div className="grid grid-cols-2 rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200/80 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setError('');
                    }}
                    className={`rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer ${
                      mode === 'signup'
                        ? 'bg-white dark:bg-teal-500/20 text-teal-700 dark:text-teal-200 shadow-sm'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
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
                    className={`rounded-lg py-2 text-xs font-semibold transition-all cursor-pointer ${
                      mode === 'login'
                        ? 'bg-white dark:bg-teal-500/20 text-teal-700 dark:text-teal-200 shadow-sm'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
                    }`}
                  >
                    Log In
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  {mode === 'signup' && (
                    <div>
                      <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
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
                    <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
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
                    <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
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
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-200"
                    >
                      {error}
                    </div>
                  )}

                  <SpecularButton
                    size="md"
                    tint={isDark ? '#14b8a6' : '#0d9488'}
                    tintOpacity={isDark ? 0.36 : 0.96}
                    textColor="#ffffff"
                    radius={12}
                    disabled={submitting}
                    className="w-full"
                    onClick={() => {
                      const form = document.querySelector('form');
                      form?.requestSubmit();
                    }}
                  >
                    <Lock className="w-4 h-4" />
                    {submitting
                      ? 'Securing…'
                      : mode === 'signup'
                        ? 'Create Private Account'
                        : 'Sign In'}
                  </SpecularButton>
                </form>

                <div className="flex items-start gap-2.5 rounded-xl bg-slate-100/90 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3 text-[11px] text-slate-600 dark:text-slate-400">
                  <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-300 shrink-0 mt-0.5" />
                  <span>
                    Local-first security: passwords are salted and hashed with Web Crypto{' '}
                    <strong className="text-slate-800 dark:text-slate-200">PBKDF2-SHA256</strong> (120,000 iterations)
                    and never leave your device.
                  </span>
                </div>
              </div>
            </BorderGlow>
          </div>
        </AnimatedContent>
      </main>
    </div>
  );
}
