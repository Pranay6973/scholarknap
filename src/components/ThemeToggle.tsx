import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/lib/theme';

/**
 * Tactile dual-icon architectural Light/Dark theme switch matching ScholarKnap's dashed craft.
 */
export function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="group relative inline-flex h-9 w-[66px] shrink-0 items-center justify-between ui-dashed bg-[var(--ui-surface)] px-1 transition-colors hover:border-[var(--ui-ink)] cursor-pointer select-none"
    >
      {/* Smooth sliding active thumb */}
      <span
        aria-hidden="true"
        className={`absolute top-1 bottom-1 w-[26px] bg-[var(--ui-btn-bg)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isDark ? 'translate-x-[28px]' : 'translate-x-0'
        }`}
      />
      <span
        className={`relative z-10 flex h-7 w-[26px] items-center justify-center transition-colors duration-200 ${
          !isDark ? 'text-[var(--ui-btn-fg)]' : 'text-[var(--ui-faint)] group-hover:text-[var(--ui-muted)]'
        }`}
      >
        <Sun className="h-3.5 w-3.5" />
      </span>
      <span
        className={`relative z-10 flex h-7 w-[26px] items-center justify-center transition-colors duration-200 ${
          isDark ? 'text-[var(--ui-btn-fg)]' : 'text-[var(--ui-faint)] group-hover:text-[var(--ui-muted)]'
        }`}
      >
        <Moon className="h-3.5 w-3.5" />
      </span>
    </button>
  );
}
