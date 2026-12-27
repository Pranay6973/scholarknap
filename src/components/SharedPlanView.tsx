import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Clock,
  Copy,
  GraduationCap,
  Home,
  Lock,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { GitHubLink } from '@/components/GitHubLink';
import { SiteFooter } from '@/components/SiteFooter';
import { ThemeToggle } from '@/components/ThemeToggle';
import { formatCurrency } from '@/lib/format';
import type { SharePayload } from '@/lib/shareState';

interface SharedPlanViewProps {
  payload: SharePayload;
  isSignedIn: boolean;
  onLoadIntoPlanner: (payload: SharePayload) => void;
  onBack: () => void;
}

const DEGREE_LABELS: Record<SharePayload['deg'], string> = {
  bachelors: "Bachelor's (4 yr)",
  associates: "Associate's (2 yr)",
  masters: "Master's",
};

const HOUSING_LABELS: Record<SharePayload['hou'], string> = {
  on_campus: 'On-Campus Dorm & Meal Plan',
  off_campus_not_with_family: 'Off-Campus Apartment',
  off_campus_with_family: 'Living with Family',
};

const RISK_LABELS: Record<SharePayload['rm'], string> = {
  conservative: 'Conservative (Safe)',
  balanced: 'Balanced',
  upside: 'Upside',
};

export function SharedPlanView({
  payload,
  isSignedIn,
  onLoadIntoPlanner,
  onBack,
}: SharedPlanViewProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission denials
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ui-bg)] text-[var(--ui-ink)]">
      {/* Sticky Minimal Architectural Header */}
      <header className="sticky top-0 z-30 h-16 md:h-20 ui-divider-b bg-[var(--ui-bg)]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full w-full max-w-6xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onBack}
            aria-label="ScholarKnap Home"
            className="flex items-center cursor-pointer shrink-0"
          >
            <BrandLogo size={32} compactOnMobile />
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <GitHubLink />
            <ThemeToggle />
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to ScholarKnap"
              className="ui-btn inline-flex h-9 items-center gap-1.5 border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 sm:px-3 font-mono text-xs text-[var(--ui-ink)] hover:bg-[var(--ui-surface-2)] cursor-pointer shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Back</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Shared Plan Card */}
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 border border-[var(--ui-info-border)] bg-[var(--ui-info-bg)] px-2.5 py-1 font-mono text-[10.5px] uppercase tracking-wider text-[var(--ui-info-fg)]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Shared Funding Snapshot · Zero-PII Link</span>
          </div>
          <h1 className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--ui-ink)]">
            {payload.cname}
          </h1>
          <p className="font-mono text-xs sm:text-sm text-[var(--ui-muted)]">
            {payload.mname} · {DEGREE_LABELS[payload.deg]} · {payload.cstate} · IPEDS #{payload.cid}
          </p>
        </div>

        {/* Structured Details Grid */}
        <section className="bg-[var(--ui-surface)] p-5 sm:p-7 ui-brackets ui-dashed space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="border border-dashed border-[var(--ui-border)] bg-[var(--ui-bg)] p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ui-faint)]">
                <Building2 className="h-3.5 w-3.5" />
                <span>Institution</span>
              </div>
              <div className="font-mono text-sm font-medium text-[var(--ui-ink)] leading-snug">
                {payload.cname}
              </div>
              <div className="font-mono text-[11px] text-[var(--ui-muted)]">
                {payload.cstate} · IPEDS #{payload.cid}
              </div>
            </div>

            <div className="border border-dashed border-[var(--ui-border)] bg-[var(--ui-bg)] p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ui-faint)]">
                <GraduationCap className="h-3.5 w-3.5" />
                <span>Major &amp; Degree</span>
              </div>
              <div className="font-mono text-sm font-medium text-[var(--ui-ink)] leading-snug">
                {payload.mname}
              </div>
              <div className="font-mono text-[11px] text-[var(--ui-muted)]">
                {DEGREE_LABELS[payload.deg]} · {payload.yrs} yrs · CIP {payload.cip}
              </div>
            </div>

            <div className="border border-dashed border-[var(--ui-border)] bg-[var(--ui-bg)] p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ui-faint)]">
                <Home className="h-3.5 w-3.5" />
                <span>Residency &amp; Housing</span>
              </div>
              <div className="font-mono text-sm font-medium text-[var(--ui-ink)] leading-snug">
                {payload.hs} Resident
              </div>
              <div className="font-mono text-[11px] text-[var(--ui-muted)]">
                {HOUSING_LABELS[payload.hou]}
              </div>
            </div>

            <div className="border border-dashed border-[var(--ui-border)] bg-[var(--ui-bg)] p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ui-faint)]">
                <Clock className="h-3.5 w-3.5" />
                <span>Knapsack Budget</span>
              </div>
              <div className="font-mono text-sm font-medium text-[var(--ui-ink)]">
                {payload.hb} hrs
              </div>
              <div className="font-mono text-[11px] text-[var(--ui-muted)]">
                Risk mode: {RISK_LABELS[payload.rm]}
              </div>
            </div>

            <div className="border border-dashed border-[var(--ui-border)] bg-[var(--ui-bg)] p-4 space-y-1.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--ui-faint)]">
                Division &amp; Transfer
              </div>
              <div className="font-mono text-sm font-medium text-[var(--ui-ink)]">
                {payload.div === 'high-school' ? 'High School' : 'College / University'}
              </div>
              <div className="font-mono text-[11px] text-[var(--ui-muted)]">
                2+2 Transfer: {payload.t22 ? 'Enabled' : 'Off'}
              </div>
            </div>

            <div className="border border-dashed border-[var(--ui-border)] bg-[var(--ui-bg)] p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ui-faint)]">
                <Lock className="h-3.5 w-3.5" />
                <span>Household Income</span>
              </div>
              <div className="font-mono text-sm font-medium text-[var(--ui-ink)]">
                {payload.inc !== undefined ? `${formatCurrency(payload.inc)}/yr` : 'Excluded'}
              </div>
              <div className="font-mono text-[11px] text-[var(--ui-muted)]">
                {payload.inc !== undefined
                  ? 'Shared explicitly by sender'
                  : 'Private by default — enter in Planner'}
              </div>
            </div>
          </div>

          {/* Eligibility Tags */}
          {payload.tags.length > 0 && (
            <div className="border-t border-dashed border-[var(--ui-border)] pt-4 space-y-2">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ui-faint)]">
                <Tag className="h-3.5 w-3.5" />
                <span>Eligibility Tags</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {payload.tags.map((tag) => (
                  <span
                    key={tag}
                    className="border border-[var(--ui-border)] bg-[var(--ui-bg)] px-2.5 py-1 font-mono text-[11px] text-[var(--ui-ink)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Action Bar */}
          <div className="border-t border-dashed border-[var(--ui-border)] pt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onLoadIntoPlanner(payload)}
              className="ui-btn inline-flex items-center justify-center gap-2 bg-[var(--ui-btn-bg)] px-4 sm:px-5 py-2.5 font-mono text-xs font-semibold text-[var(--ui-btn-fg)] hover:bg-[var(--ui-btn-hover)] cursor-pointer"
            >
              <span>{isSignedIn ? 'Load into My Planner' : 'Open & Calculate in Planner'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="ui-btn inline-flex items-center justify-center gap-1.5 border border-[var(--ui-border)] bg-[var(--ui-bg)] px-4 py-2.5 font-mono text-xs font-medium text-[var(--ui-ink)] hover:bg-[var(--ui-surface-2)] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Share Link</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onBack}
              className="ui-btn inline-flex items-center justify-center px-3 py-2.5 font-mono text-xs text-[var(--ui-muted)] hover:text-[var(--ui-ink)] cursor-pointer"
            >
              Dismiss snapshot
            </button>
          </div>
        </section>

        <p className="font-mono text-[11px] leading-relaxed text-[var(--ui-faint)]">
          This snapshot is decoded entirely inside your browser from the URL hash (<code>#plan=...</code>) and validated with Zod.
          No student name or tracking cookies are stored in the link.
        </p>
      </main>

      <SiteFooter mode="public" onNavigate={onBack} />
    </div>
  );
}
