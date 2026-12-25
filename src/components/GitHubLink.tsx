export const GITHUB_REPO_URL = 'https://github.com/Pranay6973/scholarknap';

interface GitHubLinkProps {
  variant?: 'icon' | 'footer';
}

function GitHubIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12c0 4.65 3.01 8.58 7.19 9.97.52.1.71-.23.71-.5v-1.78c-2.92.63-3.54-1.41-3.54-1.41-.48-1.21-1.17-1.53-1.17-1.53-.95-.65.07-.64.07-.64 1.06.07 1.61 1.09 1.61 1.09.94 1.6 2.46 1.14 3.06.87.09-.68.37-1.14.67-1.4-2.33-.27-4.78-1.16-4.78-5.18 0-1.14.41-2.08 1.08-2.81-.11-.27-.47-1.33.1-2.77 0 0 .88-.28 2.89 1.07a10.02 10.02 0 0 1 5.26 0c2.01-1.35 2.89-1.07 2.89-1.07.57 1.44.21 2.5.1 2.77.67.73 1.08 1.67 1.08 2.81 0 4.03-2.46 4.91-4.8 5.17.38.33.72.97.72 1.96v2.9c0 .27.19.6.72.5A10.5 10.5 0 0 0 22.5 12c0-5.8-4.7-10.5-10.5-10.5z" />
    </svg>
  );
}

export function GitHubLink({ variant = 'icon' }: GitHubLinkProps) {
  if (variant === 'footer') {
    return (
      <a
        href={GITHUB_REPO_URL}
        target="_blank"
        rel="noreferrer noopener"
        aria-label="Open ScholarKnap repository on GitHub"
        title="View ScholarKnap on GitHub"
        className="ui-btn inline-flex items-center gap-2 ui-dashed bg-[var(--ui-bg)] px-3 py-1.5 font-mono text-xs text-[var(--ui-ink)] hover:border-[var(--ui-ink)] hover:bg-[var(--ui-surface-2)]"
      >
        <GitHubIcon className="h-4 w-4 shrink-0" />
        <span>GitHub</span>
      </a>
    );
  }

  return (
    <a
      href={GITHUB_REPO_URL}
      target="_blank"
      rel="noreferrer noopener"
      aria-label="Open ScholarKnap repository on GitHub"
      title="View ScholarKnap on GitHub"
      className="ui-btn ui-dashed inline-flex h-9 w-9 shrink-0 items-center justify-center bg-[var(--ui-bg)] text-[var(--ui-ink)] hover:border-[var(--ui-ink)] hover:bg-[var(--ui-surface-2)]"
    >
      <GitHubIcon className="h-4 w-4" />
    </a>
  );
}
