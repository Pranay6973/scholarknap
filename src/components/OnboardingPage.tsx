import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Moon, Search, Sun } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { SiteFooter } from '@/components/SiteFooter';
import { US_STATES } from '@/data/constants';
import { loadMajorsForCollege, searchColleges } from '@/lib/gradbuddyClient';
import { defaultTagsForDivision } from '@/lib/shareState';
import { useTheme } from '@/lib/theme';
import type { CollegeItem, DegreeType, HousingOption, MajorItem, StudentProfile } from '@/types/gradbuddy';

interface OnboardingPageProps {
  userName: string;
  colleges: CollegeItem[];
  collegesLoading: boolean;
  collegesError: string | null;
  onComplete: (profile: StudentProfile) => void;
  onRetryColleges: () => void;
  onSignOut: () => void;
}

export function OnboardingPage({
  userName,
  colleges,
  collegesLoading,
  collegesError,
  onComplete,
  onRetryColleges,
  onSignOut,
}: OnboardingPageProps) {
  const { isDark, toggleTheme } = useTheme();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [division, setDivision] = useState<'high-school' | 'college'>('college');
  const [homeState, setHomeState] = useState('TX');
  const [degreeType, setDegreeType] = useState<DegreeType>('bachelors');

  const [collegeQuery, setCollegeQuery] = useState('');
  const [selectedCollege, setSelectedCollege] = useState<CollegeItem | null>(null);
  const [majors, setMajors] = useState<MajorItem[]>([]);
  const [loadingMajors, setLoadingMajors] = useState(false);
  const [majorError, setMajorError] = useState<string | null>(null);
  const [selectedMajorCip, setSelectedMajorCip] = useState('');
  const [selectedMajorName, setSelectedMajorName] = useState('');

  const [familyIncome, setFamilyIncome] = useState('');
  const [parentContribution, setParentContribution] = useState('0');
  const [workContribution, setWorkContribution] = useState('0');
  const [hoursBudget, setHoursBudget] = useState('15');
  const [housing, setHousing] = useState<HousingOption>('on_campus');
  const [formError, setFormError] = useState('');

  const matches = useMemo(
    () => searchColleges(colleges, collegeQuery, 12),
    [colleges, collegeQuery]
  );

  async function pickCollege(c: CollegeItem) {
    setSelectedCollege(c);
    setCollegeQuery('');
    setMajorError(null);
    setSelectedMajorCip('');
    setSelectedMajorName('');
    if (
      c.default_housing === 'on_campus' ||
      c.default_housing === 'off_campus_not_with_family' ||
      c.default_housing === 'off_campus_with_family'
    ) {
      setHousing(c.default_housing);
    }
    setLoadingMajors(true);
    // Automatically align degree type to one the selected college actually offers
    let effectiveDegree: DegreeType = degreeType;
    if (c.degrees.length > 0 && !c.degrees.includes(effectiveDegree)) {
      effectiveDegree = (c.degrees.includes('bachelors')
        ? 'bachelors'
        : c.degrees.includes('associates')
          ? 'associates'
          : c.degrees[0]) as DegreeType;
      setDegreeType(effectiveDegree);
    }
    try {
      const list = await loadMajorsForCollege(c.unit_id, effectiveDegree);
      setMajors(list);
      const first = list.find((m) => m.at_school) ?? list[0];
      if (first) {
        setSelectedMajorCip(first.cip_code);
        setSelectedMajorName(first.name);
      }
    } catch (err) {
      setMajorError(err instanceof Error ? err.message : 'Could not load majors from GradBuddy.');
    } finally {
      setLoadingMajors(false);
    }
  }

  function finishSetup() {
    setFormError('');
    if (!selectedCollege) {
      setStep(2);
      setFormError('Pick your target college from the live directory first.');
      return;
    }
    const parsedIncome = Number(familyIncome);
    if (!Number.isFinite(parsedIncome) || parsedIncome < 0 || familyIncome.trim() === '') {
      setFormError('Enter your estimated annual household income (0 if not applicable).');
      return;
    }
    const profile: StudentProfile = {
      division,
      collegeId: selectedCollege.unit_id,
      collegeName: selectedCollege.name,
      collegeState: selectedCollege.state || homeState,
      majorCip: selectedMajorCip || '11.07',
      majorName: selectedMajorName || 'General Studies',
      degreeType,
      homeState,
      familyIncome: Math.max(0, Math.min(2_000_000, Math.round(parsedIncome))),
      housing,
      graduationYears: degreeType === 'bachelors' ? 4 : 2,
      parentContribution: Math.max(0, Math.round(Number(parentContribution) || 0)),
      workContribution: Math.max(0, Math.round(Number(workContribution) || 0)),
      hoursBudget: Math.max(0, Math.min(80, Math.round(Number(hoursBudget) || 0))),
      transferTwoPlusTwo: false,
      eligibilityTags: defaultTagsForDivision(division),
      extraMonthlyPayment: 0,
      riskMode: 'balanced',
    };
    onComplete(profile);
  }

  const inputCls =
    'w-full rounded-[2px] border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3.5 py-2.5 font-mono text-xs sm:text-sm text-[var(--ui-ink)] placeholder:text-[var(--ui-faint)] outline-none focus:border-[var(--ui-ink)] transition-colors';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--ui-bg)] text-[var(--ui-ink)]">
      <header className="h-16 md:h-20 ui-divider-b bg-[var(--ui-bg)]/90 backdrop-blur-md">
        <div className="h-full w-full px-4 sm:px-6 lg:px-10 xl:px-12 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo size={22} />
            <span className="hidden sm:inline-flex items-center gap-1.5 ui-dashed bg-[var(--ui-surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--ui-muted)]">
              <span>Onboarding</span>
              <span className="text-[var(--ui-faint)]">/</span>
              <span className="text-[var(--ui-ink)]">Step 0{step}</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="ui-btn ui-dashed flex h-9 w-9 items-center justify-center bg-[var(--ui-bg)] text-[var(--ui-ink)] hover:bg-[var(--ui-surface)] cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="ui-btn ui-dashed bg-[var(--ui-bg)] px-3 h-9 font-mono text-xs text-[var(--ui-muted)] hover:text-[var(--ui-ink)] hover:bg-[var(--ui-surface)] cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="relative flex-1 flex items-center justify-center px-4 py-10">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="ui-hero-bg-layer absolute inset-0" />
          <div className="ui-noise-layer absolute inset-0" />
        </div>

        <div className="relative z-10 w-full max-w-2xl space-y-6">
          {/* Stepper Bar */}
          <div className="grid grid-cols-3 gap-2 font-mono text-xs">
            {[
              { n: 1, label: '01 Profile' },
              { n: 2, label: '02 School' },
              { n: 3, label: '03 Budget' },
            ].map((s) => (
              <div
                key={s.n}
                className={`flex items-center justify-between px-3 py-2 border border-dashed ${
                  step === s.n
                    ? 'border-[var(--ui-ink)] bg-[var(--ui-btn-bg)] text-[var(--ui-btn-fg)] font-semibold'
                    : step > s.n
                      ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-500'
                      : 'border-[var(--ui-border)] bg-[var(--ui-surface)] text-[var(--ui-faint)]'
                }`}
              >
                <span>{s.label}</span>
                {step > s.n && <Check className="h-3.5 w-3.5" />}
              </div>
            ))}
          </div>

          <div className="bg-[var(--ui-surface)] ui-dashed ui-brackets p-6 sm:p-8 space-y-6">
            {step === 1 && (
              <div className="space-y-5">
                <div className="border-b border-dashed border-[var(--ui-border)] pb-4">
                  <div className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--ui-info-fg)] mb-1">
                    STEP 01 · STUDENT PROFILE
                  </div>
                  <h1 className="font-mono text-xl sm:text-2xl font-semibold text-[var(--ui-ink)]">
                    Welcome, {userName.split(' ')[0]}.
                  </h1>
                  <p className="text-xs sm:text-sm text-[var(--ui-muted)] mt-1">
                    Tell us your real student status so we apply accurate federal loan caps and residency rules.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--ui-muted)]">
                    Your Current Division (Cosmo Hacks / Student Stage)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      {
                        value: 'high-school' as const,
                        label: 'Middle / High School',
                        hint: 'Grades 6–12 · planning a future college & degree',
                      },
                      {
                        value: 'college' as const,
                        label: 'College / University',
                        hint: 'Currently enrolled · optimizing college costs',
                      },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDivision(opt.value)}
                        className={`ui-btn py-3 px-3.5 text-left cursor-pointer space-y-0.5 ${
                          division === opt.value
                            ? 'bg-[var(--ui-btn-bg)] text-[var(--ui-btn-fg)]'
                            : 'ui-dashed bg-[var(--ui-bg)] text-[var(--ui-muted)] hover:text-[var(--ui-ink)]'
                        }`}
                      >
                        <div className="font-mono text-xs font-semibold">{opt.label}</div>
                        <div className={`text-[11px] leading-snug ${division === opt.value ? 'opacity-80' : 'text-[var(--ui-faint)]'}`}>
                          {opt.hint}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="ob-state" className="block font-mono text-[10.5px] uppercase tracking-wider text-[var(--ui-muted)]">
                      Home State (For Residency Tuition)
                    </label>
                    <select
                      id="ob-state"
                      value={homeState}
                      onChange={(e) => setHomeState(e.target.value)}
                      className={inputCls}
                    >
                      {US_STATES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="ob-degree" className="block font-mono text-[10.5px] uppercase tracking-wider text-[var(--ui-muted)]">
                      Target College Degree Goal
                    </label>
                    <select
                      id="ob-degree"
                      value={degreeType}
                      onChange={(e) => setDegreeType(e.target.value as DegreeType)}
                      className={inputCls}
                    >
                      <option value="bachelors">Bachelor&apos;s (4 yr university)</option>
                      <option value="associates">Associate&apos;s (2 yr community college)</option>
                      <option value="masters">Master&apos;s (2 yr graduate)</option>
                    </select>
                    <p className="text-[11px] text-[var(--ui-faint)] leading-snug">
                      {division === 'high-school'
                        ? 'The college degree you plan to pursue after high school.'
                        : 'The college degree program you are budgeting for.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div className="border-b border-dashed border-[var(--ui-border)] pb-4">
                  <div className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--ui-info-fg)] mb-1">
                    STEP 02 · LIVE IPEDS DIRECTORY
                  </div>
                  <h2 className="font-mono text-xl sm:text-2xl font-semibold text-[var(--ui-ink)]">
                    {division === 'high-school'
                      ? 'Choose your target future college'
                      : 'Choose your current or target college'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--ui-muted)] mt-1">
                    {division === 'high-school'
                      ? `GradBuddy models future U.S. college tuition & aid — pick a college you plan to apply to (${colleges.length.toLocaleString()} institutions live).`
                      : `Loaded live from plan.gradbuddy.io (${colleges.length.toLocaleString()} U.S. colleges & universities).`}
                  </p>
                </div>

                {collegesLoading && (
                  <div className="py-4 font-mono text-xs text-[var(--ui-muted)] text-center ui-dashed bg-[var(--ui-bg)]">
                    Loading live college directory…
                  </div>
                )}

                {collegesError && (
                  <div className="border border-amber-500/40 bg-amber-500/10 p-4 font-mono text-xs text-amber-500 flex items-center justify-between gap-3">
                    <span>{collegesError}</span>
                    <button
                      type="button"
                      onClick={onRetryColleges}
                      className="underline font-semibold shrink-0 cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center gap-2 rounded-[2px] border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3.5 py-2.5 focus-within:border-[var(--ui-ink)]">
                    <Search className="w-4 h-4 text-[var(--ui-faint)] shrink-0" />
                    <input
                      type="text"
                      value={collegeQuery}
                      onChange={(e) => setCollegeQuery(e.target.value)}
                      placeholder="Search by school name, city, or state…"
                      className="w-full bg-transparent font-mono text-xs sm:text-sm text-[var(--ui-ink)] placeholder:text-[var(--ui-faint)] outline-none"
                    />
                  </div>

                  {selectedCollege && (
                    <div className="border border-emerald-500/45 bg-emerald-500/10 px-4 py-3 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-mono text-xs sm:text-sm font-semibold text-[var(--ui-ink)]">
                          {selectedCollege.name}
                        </div>
                        <div className="text-[11px] font-mono text-[var(--ui-muted)]">
                          {[selectedCollege.city, selectedCollege.state].filter(Boolean).join(', ')} · {selectedCollege.sector} · IPEDS #{selectedCollege.unit_id}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedCollege(null)}
                        className="font-mono text-xs underline text-[var(--ui-ink)] cursor-pointer shrink-0"
                      >
                        Change
                      </button>
                    </div>
                  )}

                  {!selectedCollege && matches.length > 0 && (
                    <div className="max-h-56 overflow-y-auto border border-dashed border-[var(--ui-border)] bg-[var(--ui-bg)] divide-y divide-[var(--ui-border-subtle)]">
                      {matches.map((c) => (
                        <button
                          key={c.unit_id}
                          type="button"
                          onClick={() => void pickCollege(c)}
                          className="w-full px-4 py-2.5 text-left hover:bg-[var(--ui-surface-2)] transition-colors cursor-pointer"
                        >
                          <div className="font-mono text-xs font-medium text-[var(--ui-ink)]">{c.name}</div>
                          <div className="text-[10.5px] font-mono text-[var(--ui-faint)]">
                            {[c.city, c.state].filter(Boolean).join(', ')} · {c.sector}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {selectedCollege && (
                  <div className="space-y-1.5">
                    <label htmlFor="ob-major" className="block font-mono text-[10.5px] uppercase tracking-wider text-[var(--ui-muted)]">
                      Target Major
                    </label>
                    {loadingMajors ? (
                      <div className="py-2 font-mono text-xs text-[var(--ui-faint)]">Loading real majors from GradBuddy…</div>
                    ) : majorError ? (
                      <div className="font-mono text-xs text-rose-500">{majorError}</div>
                    ) : (
                      <select
                        id="ob-major"
                        aria-label="Target major"
                        value={selectedMajorCip}
                        onChange={(e) => {
                          const found = majors.find((m) => m.cip_code === e.target.value);
                          setSelectedMajorCip(e.target.value);
                          setSelectedMajorName(found?.name ?? '');
                        }}
                        className={inputCls}
                      >
                        {majors.slice(0, 120).map((m) => (
                          <option key={m.cip_code} value={m.cip_code}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div className="border-b border-dashed border-[var(--ui-border)] pb-4">
                  <div className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--ui-info-fg)] mb-1">
                    STEP 03 · REAL BASELINE BUDGET
                  </div>
                  <h2 className="font-mono text-xl sm:text-2xl font-semibold text-[var(--ui-ink)]">
                    Enter your real numbers
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--ui-muted)] mt-1">
                    Stored locally in your browser. Only sent to plan.gradbuddy.io when you calculate a plan.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label htmlFor="ob-income" className="block font-mono text-[10.5px] uppercase tracking-wider text-[var(--ui-muted)] mb-1.5">
                      Annual Household Income ($ USD) *
                    </label>
                    <input
                      id="ob-income"
                      type="number"
                      min={0}
                      max={2000000}
                      value={familyIncome}
                      onChange={(e) => setFamilyIncome(e.target.value)}
                      placeholder="Enter exact or estimated amount"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="ob-parent" className="block font-mono text-[10.5px] uppercase tracking-wider text-[var(--ui-muted)] mb-1.5">
                      Parent Contribution / yr ($)
                    </label>
                    <input
                      id="ob-parent"
                      type="number"
                      min={0}
                      value={parentContribution}
                      onChange={(e) => setParentContribution(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="ob-work" className="block font-mono text-[10.5px] uppercase tracking-wider text-[var(--ui-muted)] mb-1.5">
                      Student Work Income / yr ($)
                    </label>
                    <input
                      id="ob-work"
                      type="number"
                      min={0}
                      value={workContribution}
                      onChange={(e) => setWorkContribution(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label htmlFor="ob-hours" className="block font-mono text-[10.5px] uppercase tracking-wider text-[var(--ui-muted)] mb-1.5">
                      Scholarship Hours Budget
                    </label>
                    <input
                      id="ob-hours"
                      type="number"
                      min={0}
                      max={80}
                      value={hoursBudget}
                      onChange={(e) => setHoursBudget(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="ob-housing" className="block font-mono text-[10.5px] uppercase tracking-wider text-[var(--ui-muted)]">
                      Housing
                    </label>
                    <select
                      id="ob-housing"
                      value={housing}
                      onChange={(e) => setHousing(e.target.value as HousingOption)}
                      className={inputCls}
                    >
                      <option value="on_campus">On-Campus</option>
                      <option value="off_campus_not_with_family">Off-Campus</option>
                      <option value="off_campus_with_family">With Family</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {formError && (
              <div
                role="alert"
                className="border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 font-mono text-xs text-rose-500"
              >
                {formError}
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between pt-4 border-t border-dashed border-[var(--ui-border)]">
              <button
                type="button"
                disabled={step === 1}
                onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s))}
                className="ui-btn inline-flex items-center gap-1.5 ui-dashed bg-[var(--ui-bg)] px-4 py-2 font-mono text-xs text-[var(--ui-ink)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>

              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => {
                    setFormError('');
                    if (step === 2 && !selectedCollege) {
                      setFormError('Select a real college to continue.');
                      return;
                    }
                    setStep((s) => (s + 1) as 1 | 2 | 3);
                  }}
                  className="ui-btn inline-flex items-center gap-1.5 bg-[var(--ui-btn-bg)] px-5 py-2 font-mono text-xs font-semibold text-[var(--ui-btn-fg)] hover:bg-[var(--ui-btn-hover)] cursor-pointer"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={finishSetup}
                  className="ui-btn inline-flex items-center gap-1.5 bg-[var(--ui-btn-bg)] px-5 py-2 font-mono text-xs font-semibold text-[var(--ui-btn-fg)] hover:bg-[var(--ui-btn-hover)] cursor-pointer"
                >
                  <span>Open My Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </main>

      <SiteFooter mode="public" />
    </div>
  );
}
