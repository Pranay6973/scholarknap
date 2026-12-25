import { useMemo, useState } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, Building2, ExternalLink, GraduationCap, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import ContextMeter from '@/components/reactbits/ContextMeter';
import ElasticSlider from '@/components/reactbits/ElasticSlider';
import LatticeLoader from '@/components/reactbits/LatticeLoader';
import SloshGauge from '@/components/reactbits/SloshGauge';
import SpotlightCard from '@/components/reactbits/SpotlightCard';
import SquishSwitch from '@/components/reactbits/SquishSwitch';
import TearTicket from '@/components/reactbits/TearTicket';
import { US_STATES } from '@/data/constants';
import { formatCurrency, formatMonthsToYears, isSafeHttpsUrl } from '@/lib/format';
import { searchColleges } from '@/lib/gradbuddyClient';
import { computeTransferSavings } from '@/lib/knapsack';
import { runMonteCarloSimulation } from '@/lib/monteCarlo';
import { useTheme } from '@/lib/theme';
import type {
  CollegeItem,
  DegreeType,
  GradBuddyPlanResult,
  HousingOption,
  KnapsackResult,
  MajorItem,
  StudentProfile,
} from '@/types/gradbuddy';

interface PlannerViewProps {
  profile: StudentProfile;
  colleges: CollegeItem[];
  majors: MajorItem[];
  plan: GradBuddyPlanResult | null;
  planError: string | null;
  knapsack: KnapsackResult;
  loadingPlan: boolean;
  onUpdateProfile: (patch: Partial<StudentProfile>) => void;
  onSelectCollege: (college: CollegeItem) => void;
  onSaveOffer: () => void;
  onRunLiveRefresh: () => void;
}

export function PlannerView({
  profile,
  colleges,
  majors,
  plan,
  planError,
  knapsack,
  loadingPlan,
  onUpdateProfile,
  onSelectCollege,
  onSaveOffer,
  onRunLiveRefresh,
}: PlannerViewProps) {
  const { theme, isDark } = useTheme();
  const [collegeQuery, setCollegeQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const matchingColleges = useMemo(
    () => searchColleges(colleges, collegeQuery, 10),
    [colleges, collegeQuery]
  );

  const transfer = useMemo(
    () =>
      plan
        ? computeTransferSavings(plan.tuition, plan.roomAndBoard, plan.annualGrants)
        : { fourYearNetTotal: 0, transferNetTotal: 0, netSavings: 0, pctSaved: 0 },
    [plan]
  );

  const transferReduction = profile.transferTwoPlusTwo ? Math.round(transfer.netSavings * 0.65) : 0;
  const netBorrowedAfterStack = plan ? Math.max(0, plan.totalBorrowed - transferReduction) : 0;
  const baselineBorrowedNoStack = plan
    ? Math.max(netBorrowedAfterStack, plan.totalBorrowed + knapsack.totalExpectedSavings)
    : 0;

  const monteCarlo = useMemo(
    () =>
      plan
        ? runMonteCarloSimulation({
            principal: netBorrowedAfterStack,
            baselinePrincipal: baselineBorrowedNoStack,
            startingIncome: plan.startingIncome,
            extraMonthlyPayment: profile.extraMonthlyPayment,
            trials: 500,
          })
        : null,
    [plan, netBorrowedAfterStack, baselineBorrowedNoStack, profile.extraMonthlyPayment]
  );

  const stackItems = useMemo(() => {
    if (!plan) return [];
    const years = Math.max(1, profile.graduationYears);
    const totalGrants = Math.max(0, Math.round(plan.annualGrants * years));
    const familyCash = Math.max(0, Math.round((profile.parentContribution + profile.workContribution) * years));
    const stackDollars = Math.max(0, Math.round(knapsack.totalExpectedSavings));
    const loansDollars = Math.max(0, Math.round(netBorrowedAfterStack));
    return [
      { id: 'grants', label: 'Institutional Grants', value: totalGrants, tokens: totalGrants, color: isDark ? '#2dd4bf' : '#0d9488' },
      { id: 'knapsack', label: 'Your Scholarship Stack', value: stackDollars, tokens: stackDollars, color: isDark ? '#38bdf8' : '#0284c7' },
      { id: 'family', label: 'Family & Work Cash', value: familyCash, tokens: familyCash, color: isDark ? '#a78bfa' : '#7c3aed' },
      { id: 'loans', label: 'Net Loans Needed', value: loansDollars, tokens: loansDollars, color: isDark ? '#fbbf24' : '#d97706' },
    ].filter((i) => i.value > 0);
  }, [plan, profile.graduationYears, profile.parentContribution, profile.workContribution, knapsack.totalExpectedSavings, netBorrowedAfterStack, isDark]);

  const stackTotal = stackItems.reduce((s, i) => s + i.value, 0) || 1;

  const yearlyChartData = useMemo(
    () =>
      plan
        ? plan.collegeYears.map((y, idx) => ({
            year: `Year ${idx + 1}`,
            grants: y.grants,
            familyWork: y.family,
            borrowed: y.borrowed,
          }))
        : [],
    [plan]
  );

  const dtiComfortScore = useMemo(() => {
    if (!plan) return 0;
    const monthlyIncome = Math.max(1, plan.startingIncome / 12);
    const estMonthly = Math.max(0, netBorrowedAfterStack * 0.0115 + profile.extraMonthlyPayment);
    const dti = (estMonthly / monthlyIncome) * 100;
    return Math.max(5, Math.min(100, Math.round(100 - dti * 3.2)));
  }, [plan, netBorrowedAfterStack, profile.extraMonthlyPayment]);

  const activeCollege = useMemo(
    () => colleges.find((c) => c.unit_id === profile.collegeId) ?? null,
    [colleges, profile.collegeId]
  );

  const offeredDegreeOptions = useMemo(() => {
    const all: Array<{ value: DegreeType; label: string }> = [
      { value: 'bachelors', label: "Bachelor's (4y)" },
      { value: 'associates', label: "Associate's (2y)" },
      { value: 'masters', label: "Master's (2y)" },
    ];
    if (!activeCollege || activeCollege.degrees.length === 0) return all;
    const filtered = all.filter((o) => activeCollege.degrees.includes(o.value));
    return filtered.length > 0 ? filtered : all;
  }, [activeCollege]);

  const majorOptions = useMemo(() => {
    const filtered = majors.slice(0, 60);
    if (profile.majorCip && !filtered.some((m) => m.cip_code === profile.majorCip)) {
      return [
        { value: profile.majorCip, label: profile.majorName },
        ...filtered.map((m) => ({ value: m.cip_code, label: m.name })),
      ];
    }
    return filtered.map((m) => ({ value: m.cip_code, label: m.name }));
  }, [majors, profile.majorCip, profile.majorName]);

  const safeSignedUrl = isSafeHttpsUrl(plan?.signedUrl, ['uat.gradbuddy.io', 'gradbuddy.io', 'www.gradbuddy.io'])
    ? plan?.signedUrl ?? null
    : null;

  const gridColor = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';
  const tickColor = isDark ? '#94a3b8' : '#475569';
  const tooltipStyle = {
    background: isDark ? '#0b1220' : '#ffffff',
    border: isDark ? '1px solid rgba(45,212,191,0.35)' : '1px solid rgba(13,148,136,0.3)',
    borderRadius: 12,
    color: isDark ? '#f1f5f9' : '#0f172a',
    boxShadow: '0 12px 30px -12px rgba(15,23,42,0.22)',
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left Configuration Rail */}
      <div className="xl:col-span-5 space-y-5">
        <SpotlightCard theme={theme} className="sk-panel rounded-2xl p-5 sm:p-6 space-y-5 !overflow-visible" spotlightColor={isDark ? 'rgba(45, 212, 191, 0.14)' : 'rgba(13, 148, 136, 0.12)'}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-teal-600 dark:text-teal-300" />
              College &amp; Major
            </h2>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              {colleges.length.toLocaleString()} live schools
            </span>
          </div>

          <div className="relative">
            <label htmlFor="college-search" className="sr-only">
              Search U.S. colleges
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-slate-950/85 px-3 py-2.5 focus-within:border-teal-500 transition-colors">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                id="college-search"
                type="text"
                value={collegeQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setCollegeQuery(e.target.value)}
                placeholder={`${profile.collegeName} (type to switch…)`}
                className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 outline-none"
                autoComplete="off"
                maxLength={80}
              />
            </div>

            {searchFocused && matchingColleges.length > 0 && (
              <div
                className="absolute z-30 mt-2 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b1220] shadow-2xl overflow-hidden max-h-64 overflow-y-auto"
                role="listbox"
              >
                {matchingColleges.map((c) => (
                  <button
                    key={c.unit_id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      onSelectCollege(c);
                      setCollegeQuery('');
                      setSearchFocused(false);
                    }}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-teal-50 dark:hover:bg-teal-400/15 transition-colors border-b border-slate-100 dark:border-slate-800/60 last:border-0 cursor-pointer"
                  >
                    <div className="text-sm font-medium text-slate-900 dark:text-white truncate">{c.name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      {[c.city, c.state].filter(Boolean).join(', ')} · {c.sector}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="pl-major" className="block text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Target Major
              </label>
              <select
                id="pl-major"
                value={profile.majorCip}
                onChange={(e) => {
                  const opt = majorOptions.find((m) => m.value === e.target.value);
                  onUpdateProfile({
                    majorCip: e.target.value,
                    majorName: opt?.label ?? profile.majorName,
                  });
                }}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-slate-950/90 px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-teal-500 transition-colors"
              >
                {majorOptions.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pl-degree" className="block text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Degree
              </label>
              <select
                id="pl-degree"
                value={profile.degreeType}
                onChange={(e) => {
                  const val = e.target.value as DegreeType;
                  onUpdateProfile({
                    degreeType: val,
                    graduationYears: val === 'bachelors' ? 4 : 2,
                  });
                }}
                className="w-full rounded-[2px] border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 font-mono text-sm text-[var(--ui-ink)] outline-none focus:border-[var(--ui-ink)] transition-colors"
              >
                {offeredDegreeOptions.map((d) => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pl-state" className="block text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Home State
              </label>
              <select
                id="pl-state"
                value={profile.homeState}
                onChange={(e) => onUpdateProfile({ homeState: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700/80 bg-white dark:bg-slate-950/90 px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-teal-500 transition-colors"
              >
                {US_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="pl-housing" className="block text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Housing Strategy
              </label>
              <select
                id="pl-housing"
                value={profile.housing}
                onChange={(e) => onUpdateProfile({ housing: e.target.value as HousingOption })}
                className="w-full rounded-[2px] border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 font-mono text-sm text-[var(--ui-ink)] outline-none focus:border-[var(--ui-ink)] transition-colors"
              >
                <option value="on_campus">On-Campus Dorm &amp; Meal Plan</option>
                <option value="off_campus_not_with_family">Off-Campus Apartment</option>
                <option value="off_campus_with_family">Commuter (Living with Family)</option>
              </select>
            </div>
          </div>
        </SpotlightCard>

        {/* Budget Sliders */}
        <SpotlightCard theme={theme} className="sk-panel rounded-2xl p-5 sm:p-6 space-y-5" spotlightColor={isDark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(2, 132, 199, 0.12)'}>
          <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-sky-600 dark:text-sky-300" />
            Your Budget Inputs
          </h2>

          <div className="space-y-4">
            {[
              {
                label: 'Household Income',
                display: `${formatCurrency(profile.familyIncome)}/yr`,
                val: profile.familyIncome,
                max: 250000,
                step: 5000,
                minLbl: '$0',
                maxLbl: '$250k',
                color: isDark ? '#2dd4bf' : '#0d9488',
                onChange: (v: number) => onUpdateProfile({ familyIncome: Math.round(v) }),
              },
              {
                label: 'Parent Contribution',
                display: `${formatCurrency(profile.parentContribution)}/yr`,
                val: profile.parentContribution,
                max: 40000,
                step: 500,
                minLbl: '$0',
                maxLbl: '$40k',
                color: isDark ? '#a78bfa' : '#7c3aed',
                onChange: (v: number) => onUpdateProfile({ parentContribution: Math.round(v) }),
              },
              {
                label: 'Student Work Income',
                display: `${formatCurrency(profile.workContribution)}/yr`,
                val: profile.workContribution,
                max: 15000,
                step: 500,
                minLbl: '$0',
                maxLbl: '$15k',
                color: isDark ? '#38bdf8' : '#0284c7',
                onChange: (v: number) => onUpdateProfile({ workContribution: Math.round(v) }),
              },
              {
                label: 'Scholarship Hours Budget',
                display: `${profile.hoursBudget} hrs`,
                val: profile.hoursBudget,
                max: 60,
                step: 1,
                minLbl: '0h',
                maxLbl: '60h',
                color: isDark ? '#fbbf24' : '#d97706',
                onChange: (v: number) => onUpdateProfile({ hoursBudget: Math.round(v) }),
              },
              {
                label: 'Extra Monthly Payment',
                display: `+${formatCurrency(profile.extraMonthlyPayment)}/mo`,
                val: profile.extraMonthlyPayment,
                max: 600,
                step: 25,
                minLbl: '$0',
                maxLbl: '$600',
                color: isDark ? '#34d399' : '#059669',
                onChange: (v: number) => onUpdateProfile({ extraMonthlyPayment: Math.round(v) }),
              },
            ].map((s) => (
              <div key={s.label} className="space-y-1.5">
                <div className="flex justify-between gap-2 text-xs">
                  <span className="text-slate-600 dark:text-slate-400">{s.label}</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums shrink-0">
                    {s.display}
                  </span>
                </div>
                <ElasticSlider
                  value={s.val}
                  startingValue={0}
                  maxValue={s.max}
                  isStepped
                  stepSize={s.step}
                  onChange={s.onChange}
                  leftIcon={<span className="text-[10px] font-mono text-slate-400 w-7 text-right">{s.minLbl}</span>}
                  rightIcon={<span className="text-[10px] font-mono text-slate-400 w-8">{s.maxLbl}</span>}
                  valuePosition="none"
                  rangeColor={s.color}
                  trackColor={isDark ? 'rgba(148,163,184,0.22)' : 'rgba(15,23,42,0.12)'}
                  thumbColor={isDark ? '#f8fafc' : '#ffffff'}
                  thickness={8}
                  activeThickness={11}
                />
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium text-slate-900 dark:text-white">
                2+2 Community College Transfer
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {plan
                  ? `Est. savings: ${formatCurrency(transfer.netSavings)} (${transfer.pctSaved}% lower net)`
                  : 'Run a live plan to calculate savings'}
              </div>
            </div>
            <SquishSwitch
              checked={profile.transferTwoPlusTwo}
              onChange={(checked) => onUpdateProfile({ transferTwoPlusTwo: checked })}
              ariaLabel="Toggle 2+2 community college transfer path"
              trackColor={isDark ? '#1e293b' : '#cbd5e1'}
              trackOnColor={isDark ? '#14b8a6' : '#0d9488'}
            />
          </div>

          <div className="pt-2 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onRunLiveRefresh}
              disabled={loadingPlan}
              className="ui-btn inline-flex items-center justify-center rounded-[2px] bg-[var(--ui-btn-bg)] hover:bg-[var(--ui-btn-hover)] text-[var(--ui-btn-fg)] px-4 py-2 font-mono text-xs font-semibold disabled:opacity-60 cursor-pointer"
            >
              {loadingPlan ? 'Calculating…' : 'Calculate Live Plan'}
            </button>
            <button
              type="button"
              disabled={!plan}
              onClick={onSaveOffer}
              className="ui-btn inline-flex items-center justify-center rounded-[2px] ui-dashed bg-[var(--ui-bg)] hover:bg-[var(--ui-surface-2)] text-[var(--ui-ink)] px-4 py-2 font-mono text-xs font-medium disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
            >
              + Save to Compare
            </button>
          </div>
        </SpotlightCard>
      </div>

      {/* Right Analytics */}
      <div className="xl:col-span-7 space-y-6">
        {loadingPlan && !plan && (
          <SpotlightCard theme={theme} className="sk-panel rounded-2xl p-12 flex flex-col items-center justify-center gap-4">
            <LatticeLoader label="Querying live GradBuddy engine" color={isDark ? '#2dd4bf' : '#0d9488'} cellSize={6} gap={4} showTimer />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Fetching real IPEDS tuition, grants, and optimal federal/private loan allocations…
            </p>
          </SpotlightCard>
        )}

        {planError && (
          <div className="rounded-2xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-5 flex items-start gap-3 text-sm text-amber-900 dark:text-amber-100">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-300" />
            <div className="space-y-1">
              <div className="font-semibold">Live API could not compute this plan</div>
              <p className="text-xs opacity-90">{planError}</p>
              <button
                type="button"
                onClick={onRunLiveRefresh}
                className="text-xs font-semibold underline cursor-pointer pt-1"
              >
                Retry live GradBuddy request
              </button>
            </div>
          </div>
        )}

        {!loadingPlan && !plan && !planError && (
          <SpotlightCard theme={theme} className="sk-panel rounded-2xl p-12 text-center space-y-4">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Ready to run your first live calculation
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Confirm your school, major, and real budget on the left, then click{' '}
              <strong>Calculate Live Plan</strong> to query the GradBuddy Plan API. Zero fake numbers are shown before you run it.
            </p>
            <button
              type="button"
              onClick={onRunLiveRefresh}
              className="ui-btn inline-flex items-center justify-center rounded-[2px] bg-[var(--ui-btn-bg)] hover:bg-[var(--ui-btn-hover)] text-[var(--ui-btn-fg)] px-5 py-2.5 font-mono text-xs font-semibold cursor-pointer"
            >
              Calculate Live Plan
            </button>
          </SpotlightCard>
        )}

        {plan && monteCarlo && (
          <>
            <div className="sk-panel p-5 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full pb-3 border-b border-dashed border-[var(--ui-border)]">
                    <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-mono uppercase tracking-wider">
                      <span className="px-2.5 py-1 border border-[var(--ui-info-border)] bg-[var(--ui-info-bg)] text-[var(--ui-info-fg)]">
                        LIVE GRADBUDDY · {plan.engine}
                      </span>
                      {plan.freeTuitionFlag && (
                        <span className="px-2.5 py-1 bg-emerald-500/12 border border-emerald-500/40 text-emerald-600 dark:text-emerald-400">
                          FREE TUITION PROGRAM
                        </span>
                      )}
                      <span className="text-[11px] font-mono normal-case text-[var(--ui-muted)]">
                        Last calculated{' '}
                        {new Date(plan.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={onRunLiveRefresh}
                      disabled={loadingPlan}
                      className="ui-btn inline-flex items-center justify-center gap-2 rounded-[2px] bg-[var(--ui-btn-bg)] hover:bg-[var(--ui-btn-hover)] text-[var(--ui-btn-fg)] px-4 py-2.5 font-mono text-xs font-semibold shrink-0 disabled:opacity-60 cursor-pointer"
                      title="Re-run live GradBuddy calculation"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${loadingPlan ? 'animate-spin' : ''}`} />
                      <span>{loadingPlan ? 'Refreshing…' : 'Refresh Live Plan'}</span>
                    </button>
                  </div>
                  <h2 className="font-mono text-xl sm:text-2xl font-semibold text-[var(--ui-ink)] leading-snug">
                    {profile.transferTwoPlusTwo
                      ? netBorrowedAfterStack === 0
                        ? 'Debt-free at graduation with 2+2 Transfer + your scholarships!'
                        : `Est. ${formatCurrency(netBorrowedAfterStack)} borrowed with 2+2 Transfer overlay`
                      : plan.headlineTitle}
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--ui-muted)] max-w-2xl leading-relaxed">
                    {profile.transferTwoPlusTwo
                      ? `2+2 Community College Transfer overlay active (est. −${formatCurrency(transferReduction)} borrowed on top of live GradBuddy model).`
                      : plan.headlineLead}
                  </p>
                </div>
                {loadingPlan && (
                  <LatticeLoader label="Updating" color={isDark ? '#fafafa' : '#09090b'} cellSize={5} gap={3} fontSize={11} showTimer />
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                {[
                  { lbl: 'Sticker Cost / yr', val: formatCurrency(plan.tuition + plan.roomAndBoard + plan.otherExpenses), cls: 'text-[var(--ui-ink)]' },
                  { lbl: 'Est. Start Salary', val: formatCurrency(plan.startingIncome), cls: 'text-emerald-600 dark:text-emerald-400' },
                  { lbl: 'Min Fixed Pay', val: `${formatCurrency(plan.lowestFixedMonthlyPayment || plan.minimumMonthlyPayment)}/mo`, cls: 'text-amber-600 dark:text-amber-400' },
                  { lbl: 'P50 Debt-Free', val: formatMonthsToYears(monteCarlo.p50Months), cls: 'text-[var(--ui-info-fg)]' },
                ].map((m) => (
                  <div key={m.lbl} className="ui-dashed bg-[var(--ui-bg)] p-3.5">
                    <div className="text-[10px] font-mono uppercase text-[var(--ui-faint)]">{m.lbl}</div>
                    <div className={`font-mono text-base sm:text-lg font-semibold tabular-nums mt-0.5 ${m.cls}`}>{m.val}</div>
                  </div>
                ))}
              </div>

              {plan.tuitionCoveredNote && (
                <div className="flex items-start gap-2.5 bg-emerald-500/10 border border-emerald-500/35 p-3.5 font-mono text-xs text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{plan.tuitionCoveredNote}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              <SpotlightCard theme={theme} className="sk-panel rounded-2xl md:col-span-8 p-5 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">Funding Stack Composition</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Two-step grant preservation keeps estimated institutional aid when your scholarships are stacked.
                  </p>
                </div>
                <div className="flex justify-center overflow-x-auto py-1">
                  <ContextMeter
                    title={`${profile.graduationYears}-Yr Mix`}
                    items={stackItems}
                    limit={stackTotal}
                    width={320}
                    color={isDark ? '#2dd4bf' : '#0d9488'}
                    surfaceColor={isDark ? 'rgba(15, 23, 42, 0.85)' : '#f1f5f9'}
                    showRemaining={false}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {stackItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 ui-dashed bg-[var(--ui-bg)] px-3 py-2">
                      <span className="flex items-center gap-2 text-[var(--ui-muted)] min-w-0">
                        <span className="w-2.5 h-2.5 shrink-0" style={{ backgroundColor: item.color }} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="font-mono font-semibold text-[var(--ui-ink)] tabular-nums shrink-0">
                        {formatCurrency(item.value, true)}
                      </span>
                    </div>
                  ))}
                </div>
              </SpotlightCard>

              <SpotlightCard theme={theme} className="sk-panel rounded-2xl md:col-span-4 p-5 flex flex-col items-center justify-between text-center gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">Affordability</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Post-grad debt comfort</p>
                </div>
                <SloshGauge
                  value={dtiComfortScore}
                  interactive={false}
                  showValue
                  unit="%"
                  width={120}
                  height={132}
                  liquidColor={
                    dtiComfortScore >= 70
                      ? isDark ? '#2dd4bf' : '#0d9488'
                      : dtiComfortScore >= 45 ? '#d97706' : '#e11d48'
                  }
                  glassColor={isDark ? 'rgba(226, 232, 240, 0.14)' : 'rgba(15, 23, 42, 0.08)'}
                  ariaLabel="Affordability comfort score"
                />
                <div className="text-[11px] text-slate-600 dark:text-slate-300">
                  <span className="font-mono font-semibold text-teal-600 dark:text-teal-300">{monteCarlo.probUnder10PctDti}%</span> under 10% DTI ·{' '}
                  <span className="font-mono font-semibold text-sky-600 dark:text-sky-300">{monteCarlo.probUnder20PctDti}%</span> under 20%
                </div>
              </SpotlightCard>
            </div>

            <SpotlightCard theme={theme} className="sk-panel rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    Monte Carlo Repayment Uncertainty ({monteCarlo.trials} Trials)
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    P10–P90 balance bands across salary shocks, wage growth, and rate drift.
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-mono uppercase text-slate-500 dark:text-slate-400">Median Interest Saved</div>
                  <div className="text-sm font-mono font-bold text-teal-600 dark:text-teal-300 tabular-nums">
                    {formatCurrency(monteCarlo.medianInterestSaved)}
                  </div>
                </div>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={monteCarlo.series} margin={{ top: 8, right: 14, left: 4, bottom: 0 }}>
                    <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                    <XAxis dataKey="yearLabel" stroke={tickColor} fontSize={11} />
                    <YAxis tickFormatter={(v) => `$${Math.round(v / 1000)}k`} stroke={tickColor} fontSize={11} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(v, name) => [
                        formatCurrency(Number(v ?? 0)),
                        name === 'p90' ? 'Slowest (P90)' : name === 'p50' ? 'Median (P50)' : name === 'p10' ? 'Fastest (P10)' : 'Without Stack (P50)',
                      ]}
                    />
                    <Area type="monotone" dataKey="p90" stroke="rgba(217,119,6,0.45)" fill="rgba(217,119,6,0.12)" />
                    <Area type="monotone" dataKey="p10" stroke="rgba(13,148,136,0.5)" fill={isDark ? '#0b1220' : '#ffffff'} />
                    <Line type="monotone" dataKey="baselineP50" stroke="#e11d48" strokeDasharray="5 5" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="p50" stroke={isDark ? '#2dd4bf' : '#0d9488'} strokeWidth={2.5} dot={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </SpotlightCard>

            {yearlyChartData.length > 0 && (
              <SpotlightCard theme={theme} className="sk-panel rounded-2xl p-5 sm:p-6">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
                  Year-by-Year Cost &amp; Funding Breakdown
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                  {plan.livingMetro ? `GradBuddy metro living index: ${plan.livingMetro}` : 'Annual tuition, housing, and aid trajectory.'}
                </p>
                <div className="h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={yearlyChartData}>
                      <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                      <XAxis dataKey="year" stroke={tickColor} fontSize={12} />
                      <YAxis tickFormatter={(v) => `$${Math.round(v / 1000)}k`} stroke={tickColor} fontSize={11} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatCurrency(Number(v ?? 0))} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar dataKey="grants" name="Grants & Aid" stackId="a" fill={isDark ? '#2dd4bf' : '#0d9488'} />
                      <Bar dataKey="familyWork" name="Family + Work" stackId="a" fill={isDark ? '#38bdf8' : '#0284c7'} />
                      <Bar dataKey="borrowed" name="Borrowed" stackId="a" fill={isDark ? '#fbbf24' : '#d97706'} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </SpotlightCard>
            )}

            {safeSignedUrl && (
              <div className="overflow-x-auto py-1 flex flex-col items-center gap-3">
                <TearTicket
                  width={520}
                  height={134}
                  stubSize={150}
                  radius={18}
                  background={isDark ? '#0c1526' : '#f8fafc'}
                  stubBackground={isDark ? '#0f2729' : '#ccfbf1'}
                  color={isDark ? '#f1f5f9' : '#0f172a'}
                  border
                  borderColor={isDark ? 'rgba(45,212,191,0.35)' : 'rgba(13,148,136,0.35)'}
                  ariaLabel="Signed GradBuddy plan verification ticket"
                  stub={
                    <div className="h-full flex flex-col items-center justify-center p-3 text-center gap-1.5">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-teal-700 dark:text-teal-300">
                        Verified Plan
                      </span>
                      <span className="text-[10px] text-slate-600 dark:text-slate-300 font-mono">
                        SHA-Signed
                      </span>
                    </div>
                  }
                >
                  <div className="h-full flex flex-col justify-center px-5 gap-1">
                    <div className="text-[10px] font-mono uppercase tracking-widest text-teal-700 dark:text-teal-300">
                      Cryptographically Signed GradBuddy Plan
                    </div>
                    <div className="text-base font-bold text-slate-900 dark:text-white truncate">{plan.collegeName}</div>
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      {plan.majorName} · Family income excluded from signed link.
                    </div>
                  </div>
                </TearTicket>
                <a
                  href={safeSignedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-teal-700 dark:bg-emerald-500 text-white dark:text-slate-950 font-semibold text-xs px-5 py-2 hover:bg-teal-600 dark:hover:bg-emerald-400 transition-colors shadow-sm"
                >
                  Open Verified Plan on GradBuddy <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
