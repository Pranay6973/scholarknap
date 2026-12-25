import { useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar, Code2, ExternalLink, Lock, Plus, Sparkles, Trash2, Unlock, Upload } from 'lucide-react';
import ActivityRibbon from '@/components/reactbits/ActivityRibbon';
import ElasticSlider from '@/components/reactbits/ElasticSlider';
import GlideSelect from '@/components/reactbits/GlideSelect';
import RubberSegment from '@/components/reactbits/RubberSegment';
import SpotlightCard from '@/components/reactbits/SpotlightCard';
import SpringCheck from '@/components/reactbits/SpringCheck';
import SquishSwitch from '@/components/reactbits/SquishSwitch';
import { downloadTextFile, formatCurrency, isSafeHttpsUrl, neutralizeCsvFormula, sanitizeSingleLine } from '@/lib/format';
import { generateScholarshipCalendarIcs } from '@/lib/icsExport';
import { computeMarginalHourValue, computeParetoFrontier } from '@/lib/knapsack';
import { useTheme } from '@/lib/theme';
import type { KnapsackResult, ScholarshipItem, StudentProfile } from '@/types/gradbuddy';

interface KnapsackLabViewProps {
  profile: StudentProfile;
  knapsack: KnapsackResult;
  catalog: ScholarshipItem[];
  baseBorrowed: number;
  startingIncome: number;
  lockedIds: string[];
  excludedIds: string[];
  onHoursChange: (hours: number) => void;
  onRiskModeChange: (mode: 'balanced' | 'conservative' | 'upside') => void;
  onToggleLock: (id: string) => void;
  onToggleExclude: (id: string) => void;
  onAddScholarship: (item: ScholarshipItem) => void;
  onImportScholarships: (items: ScholarshipItem[]) => void;
  onDeleteScholarship: (id: string) => void;
}

const CATEGORIES: ScholarshipItem['category'][] = [
  'Grant',
  'Community',
  'National Merit',
  'STEM',
  'Essay-Light',
  'Work-Study',
];

function createItemId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `sch-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function KnapsackLabView({
  profile,
  knapsack,
  catalog,
  baseBorrowed,
  startingIncome,
  lockedIds,
  excludedIds,
  onHoursChange,
  onRiskModeChange,
  onToggleLock,
  onToggleExclude,
  onAddScholarship,
  onImportScholarships,
  onDeleteScholarship,
}: KnapsackLabViewProps) {
  const { theme, isDark } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [provider, setProvider] = useState('');
  const [category, setCategory] = useState<ScholarshipItem['category']>('Community');
  const [annualAmount, setAnnualAmount] = useState('');
  const [effortHours, setEffortHours] = useState('3');
  const [winPercent, setWinPercent] = useState('35');
  const [isRecurring, setIsRecurring] = useState(false);
  const [deadlineWindow, setDeadlineWindow] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [formError, setFormError] = useState('');
  const [showMath, setShowMath] = useState(false);

  const pareto = useMemo(
    () =>
      catalog.length > 0
        ? computeParetoFrontier(
            {
              items: catalog,
              degreeYears: profile.graduationYears,
              activeTags: [],
              lockedIds,
              excludedIds,
              riskMode: profile.riskMode,
            },
            baseBorrowed,
            Math.max(1, startingIncome),
            60
          )
        : [],
    [catalog, profile.graduationYears, lockedIds, excludedIds, profile.riskMode, baseBorrowed, startingIncome]
  );

  const marginal = useMemo(
    () =>
      catalog.length > 0
        ? computeMarginalHourValue(
            {
              items: catalog,
              hoursBudget: profile.hoursBudget,
              degreeYears: profile.graduationYears,
              activeTags: [],
              lockedIds,
              excludedIds,
              riskMode: profile.riskMode,
            },
            5
          )
        : { additionalSavings: 0, perExtraHour: 0, nextBestItem: null },
    [catalog, profile.hoursBudget, profile.graduationYears, lockedIds, excludedIds, profile.riskMode]
  );

  const ribbonData = useMemo(
    () => pareto.map((p) => ({ label: `${p.hoursBudget}h`, value: p.expectedSavings })),
    [pareto]
  );

  const lockedSet = useMemo(() => new Set(lockedIds), [lockedIds]);
  const excludedSet = useMemo(() => new Set(excludedIds), [excludedIds]);

  // Keep excluded items visible in the matrix so users can always re-include them
  const matrixRows = useMemo(() => {
    const presentIds = new Set(knapsack.allItems.map((r) => r.item.id));
    const excludedRows = catalog
      .filter((item) => excludedSet.has(item.id) && !presentIds.has(item.id))
      .map((item) => {
        const totalPotentialValue = Math.round(item.annualAmount * (item.isRecurring ? Math.max(1, profile.graduationYears) : 1));
        const expectedValue = Math.round(totalPotentialValue * item.winProbability);
        return {
          item,
          totalPotentialValue,
          expectedValue,
          evPerHour: item.effortHours > 0 ? Math.round(expectedValue / item.effortHours) : 0,
          selected: false,
          locked: false,
        };
      });
    return [...knapsack.allItems, ...excludedRows];
  }, [knapsack.allItems, catalog, excludedSet, profile.graduationYears]);

  function handleAdd(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    const cleanName = sanitizeSingleLine(name, 100);
    if (cleanName.length < 2) {
      setFormError('Enter a scholarship or grant name.');
      return;
    }
    const amt = Number(annualAmount);
    if (!Number.isFinite(amt) || amt <= 0 || amt > 200_000) {
      setFormError('Enter a valid annual dollar amount greater than 0.');
      return;
    }
    const hrs = Number(effortHours);
    if (!Number.isFinite(hrs) || hrs < 0.5 || hrs > 100) {
      setFormError('Effort hours must be between 0.5 and 100.');
      return;
    }
    const pct = Number(winPercent);
    if (!Number.isFinite(pct) || pct < 1 || pct > 100) {
      setFormError('Estimated win probability must be between 1% and 100%.');
      return;
    }
    const cleanUrl = sourceUrl.trim();
    if (cleanUrl && !isSafeHttpsUrl(cleanUrl)) {
      setFormError('Official link must start with https://');
      return;
    }

    onAddScholarship({
      id: createItemId(),
      name: cleanName,
      provider: sanitizeSingleLine(provider || 'Self-reported', 80),
      category,
      annualAmount: Math.round(amt),
      isRecurring,
      effortHours: Math.round(hrs * 2) / 2,
      winProbability: pct / 100,
      deadlineWindow: sanitizeSingleLine(deadlineWindow || 'Custom deadline', 40),
      tags: [profile.division === 'high-school' ? 'high-school' : 'college'],
      sourceUrl: cleanUrl || '',
      tip: '',
    });

    setName('');
    setProvider('');
    setAnnualAmount('');
    setDeadlineWindow('');
    setSourceUrl('');
    setFormError('');
  }

  function parseCsvRow(line: string): string[] {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  }

  function handleCsvFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 512_000) {
      setFormError('CSV file must be under 500 KB.');
      return;
    }
    const remainingCapacity = Math.max(0, 200 - catalog.length);
    if (remainingCapacity === 0) {
      setFormError('Maximum 200 scholarships reached.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const parsed: ScholarshipItem[] = [];
      for (const line of lines.slice(0, Math.min(100, remainingCapacity + 1))) {
        const cols = parseCsvRow(line);
        if (cols[0]?.toLowerCase() === 'name') continue;
        const cleanTitle = neutralizeCsvFormula(sanitizeSingleLine(cols[0] ?? '', 100));
        const amt = Number(cols[1]);
        const hrs = Number(cols[2]);
        const winPct = Number(cols[3]);
        if (cleanTitle.length < 2 || !Number.isFinite(amt) || amt <= 0 || amt > 200_000 || !Number.isFinite(hrs) || hrs < 0.5 || hrs > 100) continue;
        const safeUrl = cols[7] && isSafeHttpsUrl(cols[7]) ? cols[7] : '';
        parsed.push({
          id: createItemId(),
          name: cleanTitle,
          provider: neutralizeCsvFormula(sanitizeSingleLine(cols[5] || 'CSV Import', 80)),
          category: 'Community',
          annualAmount: Math.round(amt),
          isRecurring: cols[4]?.toLowerCase() === 'true',
          effortHours: Math.max(0.5, Math.min(100, Math.round(hrs * 2) / 2)),
          winProbability: Math.max(0.01, Math.min(1, Number.isFinite(winPct) ? winPct / 100 : 0.3)),
          deadlineWindow: neutralizeCsvFormula(sanitizeSingleLine(cols[6] || 'Imported', 40)),
          tags: [profile.division === 'high-school' ? 'high-school' : 'college'],
          sourceUrl: safeUrl,
          tip: '',
        });
      }
      if (parsed.length === 0) {
        setFormError('No valid rows found. Format: name,amount,hours,win_pct,recurring,provider,deadline,https_url');
      } else {
        setFormError('');
        onImportScholarships(parsed);
      }
    };
    reader.readAsText(file);
  }

  const gridColor = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';
  const tickColor = isDark ? '#94a3b8' : '#475569';
  const tooltipStyle = {
    background: isDark ? '#0f1012' : '#ffffff',
    border: isDark ? '1px dashed rgba(255,255,255,0.22)' : '1px dashed rgba(9,9,11,0.24)',
    borderRadius: 2,
    color: isDark ? '#fafafa' : '#09090b',
  };
  const inputCls =
    'w-full rounded-[2px] border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 font-mono text-xs sm:text-sm text-[var(--ui-ink)] placeholder:text-[var(--ui-faint)] outline-none focus:border-[var(--ui-ink)] transition-colors';

  return (
    <div className="space-y-6">
      {/* Control Deck */}
      <div className="sk-panel p-6 md:p-7 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 border border-[var(--ui-info-border)] bg-[var(--ui-info-bg)] px-2.5 py-0.5 text-[10.5px] font-mono uppercase tracking-widest text-[var(--ui-info-fg)]">
              <Sparkles className="w-3 h-3" />
              Exact 0/1 Dynamic Programming Solver
            </div>
            <h2 className="font-mono text-xl md:text-2xl font-semibold tracking-tight text-[var(--ui-ink)]">
              Your Personal Scholarship Knapsack
            </h2>
            <p className="text-[var(--ui-muted)] text-xs sm:text-sm max-w-2xl leading-relaxed">
              Add real scholarships, grants, or work-study options you plan to apply for. ScholarKnap packs the
              highest expected value subset into your real application time budget.
            </p>
          </div>
          <RubberSegment
            aria-label="Optimization risk mode"
            items={[
              { value: 'conservative', label: 'Safe' },
              { value: 'balanced', label: 'Balanced' },
              { value: 'upside', label: 'Upside' },
            ]}
            value={profile.riskMode}
            onChange={(v) => onRiskModeChange(v as 'balanced' | 'conservative' | 'upside')}
            trackColor={isDark ? '#08090a' : '#f4f4f5'}
            thumbColor={isDark ? '#fafafa' : '#09090b'}
            textColor={isDark ? '#a1a1aa' : '#52525b'}
            activeTextColor={isDark ? '#09090b' : '#fafafa'}
            size="sm"
            radius={2}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center pt-3 border-t border-dashed border-[var(--ui-border)]">
          <div className="lg:col-span-2 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--ui-faint)]">
              <span>Application Time Budget</span>
              <span className="font-semibold text-[var(--ui-ink)] tabular-nums">
                {profile.hoursBudget}h budget · {knapsack.totalHoursUsed}h packed · {knapsack.hoursRemaining}h spare
              </span>
            </div>
            <ElasticSlider
              value={profile.hoursBudget}
              startingValue={0}
              maxValue={60}
              isStepped
              stepSize={1}
              onChange={onHoursChange}
              formatValue={(v) => `${Math.round(v)}h`}
              leftIcon={<span className="text-[11px] font-mono text-[var(--ui-faint)]">0h</span>}
              rightIcon={<span className="text-[11px] font-mono text-[var(--ui-faint)]">60h</span>}
              rangeColor={isDark ? '#fafafa' : '#09090b'}
              trackColor={isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(9, 9, 11, 0.14)'}
              thumbColor={isDark ? '#fafafa' : '#09090b'}
              valuePosition="top"
              thickness={8}
              activeThickness={12}
            />
          </div>

          <div className="ui-dashed bg-[var(--ui-bg)] p-4 space-y-1">
            <div className="text-[10.5px] font-mono uppercase tracking-wider text-[var(--ui-info-fg)]">
              Marginal +5 Hour Gain
            </div>
            <div className="font-mono text-2xl font-semibold text-[var(--ui-ink)] tabular-nums">
              +{formatCurrency(marginal.additionalSavings)}
            </div>
            <p className="font-mono text-[11px] text-[var(--ui-muted)]">
              {catalog.length === 0
                ? 'Add scholarships below to compute ROI.'
                : marginal.nextBestItem
                  ? `Next unlock: ${marginal.nextBestItem.name}`
                  : 'All added opportunities are packed.'}
            </p>
          </div>
        </div>
      </div>

      {/* Add Real Scholarship Form */}
      <SpotlightCard theme={theme} className="sk-panel rounded-2xl p-6 space-y-5 !overflow-visible">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-teal-600 dark:text-teal-300" />
              Add a Real Scholarship or Grant
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No mock lists pre-loaded — every item in your knapsack is verified by you.
            </p>
          </div>
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                handleCsvFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-teal-500/60 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-teal-600 dark:text-teal-300" />
              Import CSV
            </button>
          </div>
        </div>

        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="lg:col-span-2">
            <label htmlFor="sch-name" className="block text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 mb-1">
              Award Name *
            </label>
            <input
              id="sch-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Austin Community Foundation Grant"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="sch-provider" className="block text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 mb-1">
              Provider / Org
            </label>
            <input
              id="sch-provider"
              type="text"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              placeholder="Organization name"
              className={inputCls}
            />
          </div>

          <div className="space-y-1">
            <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400">Category</div>
            <GlideSelect
              ariaLabel="Scholarship category"
              options={CATEGORIES.map((c) => ({ value: c, label: c }))}
              value={category}
              onChange={(v) => setCategory(v as ScholarshipItem['category'])}
              accentColor={isDark ? '#2dd4bf' : '#0d9488'}
              surfaceColor={isDark ? '#0b1220' : '#ffffff'}
              highlightColor={isDark ? 'rgba(45, 212, 191, 0.16)' : 'rgba(13, 148, 136, 0.12)'}
              textColor={isDark ? '#f1f5f9' : '#0f172a'}
              size="sm"
              radius={10}
              menuWidth={190}
            />
          </div>

          <div>
            <label htmlFor="sch-amount" className="block text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 mb-1">
              Annual Amount ($) *
            </label>
            <input
              id="sch-amount"
              type="number"
              required
              min={1}
              max={200000}
              value={annualAmount}
              onChange={(e) => setAnnualAmount(e.target.value)}
              placeholder="2500"
              className={`${inputCls} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="sch-hours" className="block text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 mb-1">
              Effort Hours *
            </label>
            <input
              id="sch-hours"
              type="number"
              required
              step={0.5}
              min={0.5}
              max={100}
              value={effortHours}
              onChange={(e) => setEffortHours(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="sch-odds" className="block text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 mb-1">
              Est. Win Odds (%) *
            </label>
            <input
              id="sch-odds"
              type="number"
              required
              min={1}
              max={100}
              value={winPercent}
              onChange={(e) => setWinPercent(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="sch-deadline" className="block text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 mb-1">
              Deadline
            </label>
            <input
              id="sch-deadline"
              type="text"
              value={deadlineWindow}
              onChange={(e) => setDeadlineWindow(e.target.value)}
              placeholder="e.g., Mar 15, 2027"
              className={inputCls}
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="sch-url" className="block text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 mb-1">
              Official Link (https://)
            </label>
            <input
              id="sch-url"
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://example.org/scholarship"
              className={inputCls}
            />
          </div>

          <div className="flex items-center justify-between gap-2 pt-5">
            <span className="text-xs text-slate-700 dark:text-slate-300">Renewable yearly</span>
            <SquishSwitch
              checked={isRecurring}
              onChange={setIsRecurring}
              ariaLabel="Renewable every year"
              trackColor={isDark ? '#1e293b' : '#cbd5e1'}
              trackOnColor={isDark ? '#14b8a6' : '#0d9488'}
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              className="ui-btn w-full inline-flex items-center justify-center gap-2 rounded-[2px] bg-[var(--ui-btn-bg)] hover:bg-[var(--ui-btn-hover)] text-[var(--ui-btn-fg)] font-mono font-semibold text-xs px-4 py-2.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add to Knapsack
            </button>
          </div>
        </form>

        {formError && (
          <div className="rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-200">
            {formError}
          </div>
        )}
      </SpotlightCard>

      {catalog.length === 0 ? (
        <SpotlightCard theme={theme} className="sk-panel rounded-2xl p-12 text-center space-y-3">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            Your knapsack is currently empty
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Add real scholarships above (or import a CSV from your school counselor). Once you add 2 or more, the exact DP solver, Pareto frontier, and marginal ROI curves appear live here.
          </p>
        </SpotlightCard>
      ) : (
        <>
          {/* Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Expected Savings', value: formatCurrency(knapsack.totalExpectedSavings), cls: 'text-teal-600 dark:text-teal-300' },
              { label: 'Conservative Floor', value: formatCurrency(knapsack.conservativeSavings), cls: 'text-sky-600 dark:text-sky-300' },
              { label: 'Full Upside Ceiling', value: formatCurrency(knapsack.totalPotentialSavings), cls: 'text-amber-600 dark:text-amber-300' },
              { label: 'Effective Hourly ROI', value: `${formatCurrency(knapsack.effectiveHourlyValue)}/hr`, cls: 'text-violet-600 dark:text-violet-300' },
            ].map((m) => (
              <SpotlightCard key={m.label} theme={theme} className="sk-panel rounded-2xl p-5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                  {m.label}
                </div>
                <div className={`text-2xl sm:text-3xl font-bold tabular-nums ${m.cls}`}>{m.value}</div>
              </SpotlightCard>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <SpotlightCard theme={theme} className="sk-panel xl:col-span-2 rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                    Pareto Frontier: Effort Hours vs. Debt Reduction
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Computed from {knapsack.solverCellsEvaluated.toLocaleString()} DP states over your real entries.
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {knapsack.selectedItems.length} packed / {catalog.length} added
                </span>
              </div>
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={pareto} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
                    <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                    <XAxis dataKey="hoursBudget" tickFormatter={(v) => `${v}h`} stroke={tickColor} fontSize={12} />
                    <YAxis tickFormatter={(v) => `$${Math.round(v / 1000)}k`} stroke={tickColor} fontSize={12} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value, name) => [
                        formatCurrency(Number(value ?? 0)),
                        name === 'expectedSavings'
                          ? 'Expected Savings'
                          : name === 'potentialSavings'
                            ? 'Full Upside Ceiling'
                            : 'Est. Remaining Debt',
                      ]}
                      labelFormatter={(v) => `Time Budget: ${v} hours`}
                    />
                    <Area
                      type="monotone"
                      dataKey="potentialSavings"
                      fill={isDark ? 'rgba(56,189,248,0.08)' : 'rgba(2,132,199,0.09)'}
                      stroke={isDark ? 'rgba(56,189,248,0.35)' : 'rgba(2,132,199,0.35)'}
                      strokeWidth={1.5}
                    />
                    <Bar dataKey="expectedSavings" fill={isDark ? '#2dd4bf' : '#0d9488'} radius={[6, 6, 0, 0]} maxBarSize={30} />
                    <Line
                      type="monotone"
                      dataKey="estimatedBorrowed"
                      stroke={isDark ? '#fbbf24' : '#d97706'}
                      strokeWidth={2.5}
                      dot={{ r: 3, fill: isDark ? '#fbbf24' : '#d97706' }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </SpotlightCard>

            <SpotlightCard theme={theme} className="sk-panel rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
                  Diminishing Returns Curve
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Scrub across your hours budget to see expected return.
                </p>
              </div>
              <div className="flex justify-center py-2 overflow-x-auto">
                <ActivityRibbon
                  data={ribbonData}
                  label="Expected Savings"
                  unit=""
                  formatValue={(v) => formatCurrency(v)}
                  color={isDark ? '#2dd4bf' : '#0d9488'}
                  width={265}
                  height={118}
                  showGrid
                  showDelta
                  showRange
                />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Each additional scholarship you enter immediately re-solves your optimal allocation.
              </p>
            </SpotlightCard>
          </div>

          {/* Matrix Table */}
          <SpotlightCard theme={theme} className="sk-panel rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                Your Scholarship Matrix
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                {knapsack.totalHoursUsed > profile.hoursBudget && (
                  <span className="border border-amber-500/45 bg-amber-500/12 px-2.5 py-1 font-mono text-[10.5px] text-amber-500">
                    Locked hours ({knapsack.totalHoursUsed}h) exceed budget ({profile.hoursBudget}h)
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setShowMath((v) => !v)}
                  className="ui-btn inline-flex items-center gap-1.5 rounded-[2px] ui-dashed bg-[var(--ui-bg)] px-3 py-1.5 text-xs font-mono text-[var(--ui-ink)] hover:bg-[var(--ui-surface-2)] cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  {showMath ? 'Hide DP Math' : 'Inspect DP Math'}
                </button>
                {knapsack.selectedItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const ics = generateScholarshipCalendarIcs(knapsack.selectedItems);
                      downloadTextFile('scholarknap-deadlines.ics', ics);
                    }}
                    className="ui-btn inline-flex items-center gap-1.5 rounded-[2px] bg-[var(--ui-btn-bg)] text-[var(--ui-btn-fg)] font-mono font-semibold text-xs px-3 py-1.5 hover:bg-[var(--ui-btn-hover)] cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    Export Deadlines (.ics)
                  </button>
                )}
              </div>
            </div>

            {showMath && (
              <div className="mb-5 ui-dashed bg-[var(--ui-bg)] p-4 text-xs font-mono space-y-1.5 text-[var(--ui-muted)]">
                <div className="text-[var(--ui-ink)] font-semibold">
                  Exact 0/1 Knapsack Recurrence (0.5h integer weights)
                </div>
                <div>dp[i][w] = max(dp[i-1][w], dp[i-1][w - 2·h_i] + U(award_i, p_i, mode))</div>
                <div>
                  Risk Mode: <span className="text-[var(--ui-ink)]">{profile.riskMode}</span> ·
                  Utility: {profile.riskMode === 'conservative' ? 'potential × p^1.45' : profile.riskMode === 'upside' ? 'potential × p^0.72' : 'potential × p'} ·
                  States Evaluated: <span className="text-[var(--ui-info-fg)]">{knapsack.solverCellsEvaluated.toLocaleString()}</span>
                </div>
              </div>
            )}

            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
              {matrixRows.map((entry) => {
                const { item, selected, locked, expectedValue, evPerHour } = entry;
                const isExcluded = excludedSet.has(item.id);
                const safeHref = isSafeHttpsUrl(item.sourceUrl) ? item.sourceUrl : null;
                return (
                  <div key={item.id} className={`rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 ${isExcluded ? 'opacity-60' : ''}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-mono font-semibold mb-1 ${
                            isExcluded
                              ? 'bg-stone-200 dark:bg-slate-800 text-stone-500 dark:text-slate-500'
                              : locked
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                : selected
                                  ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300'
                                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {isExcluded ? 'EXCLUDED' : locked ? 'LOCKED' : selected ? 'PACKED' : 'SKIPPED'}
                        </span>
                        <div className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>{item.name}</span>
                          {safeHref && (
                            <a href={safeHref} target="_blank" rel="noopener noreferrer" className="text-teal-600 dark:text-teal-300">
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {item.provider} · {item.effortHours}h · {Math.round(item.winProbability * 100)}% odds
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-bold text-teal-600 dark:text-teal-300 text-sm">
                          {formatCurrency(expectedValue)}
                        </div>
                        <div className="font-mono text-[11px] text-amber-600 dark:text-amber-300">
                          {formatCurrency(evPerHour)}/h
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleLock(item.id)}
                          aria-pressed={lockedSet.has(item.id)}
                          className="inline-flex items-center gap-1 rounded-[2px] px-2 py-1 text-xs border border-[var(--ui-border)] text-[var(--ui-ink)]"
                        >
                          {lockedSet.has(item.id) ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                          {lockedSet.has(item.id) ? 'Unlock' : 'Lock'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteScholarship(item.id)}
                          className="text-slate-400 hover:text-rose-500 p-1"
                          aria-label={`Delete ${item.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <SpringCheck
                        checked={!isExcluded}
                        onChange={() => onToggleExclude(item.id)}
                        label={<span className="text-xs text-slate-600 dark:text-slate-300">Include</span>}
                        strike="none"
                        color={isDark ? '#2dd4bf' : '#0d9488'}
                        fillColor={isDark ? '#2dd4bf' : '#0d9488'}
                        checkColor={isDark ? '#041214' : '#ffffff'}
                        boxSize={17}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-3 pr-3">Status</th>
                    <th className="py-3 pr-4">Opportunity</th>
                    <th className="py-3 pr-3 text-right">Annual</th>
                    <th className="py-3 pr-3 text-right">Hours</th>
                    <th className="py-3 pr-3 text-right">Win %</th>
                    <th className="py-3 pr-3 text-right">EV</th>
                    <th className="py-3 pr-3 text-right">EV / hr</th>
                    <th className="py-3 text-right">Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                  {matrixRows.map((entry) => {
                    const { item, selected, locked, expectedValue, evPerHour } = entry;
                    const isExcluded = excludedSet.has(item.id);
                    const safeHref = isSafeHttpsUrl(item.sourceUrl) ? item.sourceUrl : null;
                    return (
                      <tr key={item.id} className={`hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors ${isExcluded ? 'opacity-60' : ''}`}>
                        <td className="py-3.5 pr-3">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-mono font-semibold ${
                              isExcluded
                                ? 'bg-stone-200/80 dark:bg-slate-800 text-stone-500 dark:text-slate-500'
                                : locked
                                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                                  : selected
                                    ? 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border border-teal-500/30'
                                    : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {isExcluded ? 'EXCLUDED' : locked ? 'LOCKED' : selected ? 'PACKED' : 'SKIPPED'}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-white">
                            <span>{item.name}</span>
                            {safeHref && (
                              <a href={safeHref} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-teal-600 dark:hover:text-teal-300">
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {item.provider} · {item.category} · {item.isRecurring ? 'Renewable' : 'One-time'} · {item.deadlineWindow}
                          </div>
                        </td>
                        <td className="py-3.5 pr-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                          {formatCurrency(item.annualAmount)}
                        </td>
                        <td className="py-3.5 pr-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {item.effortHours}h
                        </td>
                        <td className="py-3.5 pr-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {Math.round(item.winProbability * 100)}%
                        </td>
                        <td className="py-3.5 pr-3 text-right font-mono tabular-nums text-teal-600 dark:text-teal-300 font-semibold">
                          {formatCurrency(expectedValue)}
                        </td>
                        <td className="py-3.5 pr-3 text-right font-mono tabular-nums text-amber-600 dark:text-amber-300">
                          {formatCurrency(evPerHour)}/h
                        </td>
                        <td className="py-3.5 text-right">
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => onToggleLock(item.id)}
                              aria-pressed={lockedSet.has(item.id)}
                              className={`inline-flex items-center gap-1 rounded-[2px] px-2 py-1 text-xs border transition-colors cursor-pointer ${
                                lockedSet.has(item.id)
                                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-500'
                                  : 'border-[var(--ui-border)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]'
                              }`}
                            >
                              {lockedSet.has(item.id) ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                              {lockedSet.has(item.id) ? 'Unlock' : 'Lock'}
                            </button>
                            <SpringCheck
                              checked={!isExcluded}
                              onChange={() => onToggleExclude(item.id)}
                              label=""
                              strike="none"
                              ariaLabel={`Include ${item.name}`}
                              color={isDark ? '#2dd4bf' : '#0d9488'}
                              fillColor={isDark ? '#2dd4bf' : '#0d9488'}
                              checkColor={isDark ? '#041214' : '#ffffff'}
                              boxSize={18}
                            />
                            <button
                              type="button"
                              onClick={() => onDeleteScholarship(item.id)}
                              className="text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                              aria-label={`Remove ${item.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </SpotlightCard>
        </>
      )}
    </div>
  );
}
