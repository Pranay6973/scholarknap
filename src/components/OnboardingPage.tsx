import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Moon, Search, Sun } from 'lucide-react';
import BorderGlow from '@/components/reactbits/BorderGlow';
import GlideSelect from '@/components/reactbits/GlideSelect';
import LatticeLoader from '@/components/reactbits/LatticeLoader';
import RubberSegment from '@/components/reactbits/RubberSegment';
import SpecularButton from '@/components/reactbits/SpecularButton';
import { BrandLogo } from '@/components/BrandLogo';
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
    try {
      const list = await loadMajorsForCollege(c.unit_id, degreeType);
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
    'w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/90 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-teal-500 transition-colors';

  return (
    <div className="min-h-screen flex flex-col">
      <header className="px-4 sm:px-6 lg:px-8 h-16 max-w-5xl w-full mx-auto flex items-center justify-between">
        <BrandLogo size={34} />
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 text-slate-700 dark:text-amber-300 cursor-pointer shadow-sm"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-2xl space-y-6">
          {/* Progress indicator */}
          <div className="flex items-center justify-between gap-2 px-1">
            {[
              { n: 1, label: 'Student Profile' },
              { n: 2, label: 'Target School' },
              { n: 3, label: 'Real Budget' },
            ].map((s) => (
              <div key={s.n} className="flex items-center gap-2 flex-1">
                <div
                  className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-mono font-bold transition-all shrink-0 ${
                    step > s.n
                      ? 'bg-teal-600 dark:bg-teal-400 text-white dark:text-slate-950'
                      : step === s.n
                        ? 'bg-teal-500/20 border-2 border-teal-600 dark:border-teal-400 text-teal-700 dark:text-teal-300'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {step > s.n ? <CheckCircle2 className="w-4 h-4" /> : s.n}
                </div>
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300 hidden sm:inline">
                  {s.label}
                </span>
                {s.n < 3 && <div className="flex-1 h-px bg-slate-300 dark:bg-slate-800" />}
              </div>
            ))}
          </div>

          <BorderGlow
            glowColor="166 58 34"
            backgroundColor={isDark ? '#0e131b' : '#ffffff'}
            borderRadius={24}
            colors={isDark ? ['#10b981', '#0ea5e9'] : ['#0f766e', '#0369a1']}
            fillOpacity={isDark ? 0.18 : 0.05}
            className="!overflow-visible"
          >
            <div className="p-6 sm:p-8 space-y-6">
              {step === 1 && (
                <div className="space-y-5">
                  <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                      Welcome, {userName.split(' ')[0]}!
                    </h1>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      Tell us your real student status so we can pull accurate federal loan rules and state residency data.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Current Division
                    </div>
                    <RubberSegment
                      aria-label="Student division"
                      items={[
                        { value: 'high-school', label: 'Middle / High School' },
                        { value: 'college', label: 'College / University' },
                      ]}
                      value={division}
                      onChange={(v) => setDivision(v as 'high-school' | 'college')}
                      trackColor={isDark ? 'rgba(15, 23, 42, 0.9)' : '#e2e8f0'}
                      thumbColor={isDark ? '#2dd4bf' : '#0d9488'}
                      textColor={isDark ? '#cbd5e1' : '#334155'}
                      activeTextColor={isDark ? '#041214' : '#ffffff'}
                      size="md"
                      radius={12}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Home State
                      </div>
                      <GlideSelect
                        ariaLabel="Home state"
                        options={US_STATES.map((s) => ({ value: s, label: s }))}
                        value={homeState}
                        onChange={setHomeState}
                        accentColor={isDark ? '#2dd4bf' : '#0d9488'}
                        surfaceColor={isDark ? '#0b1220' : '#ffffff'}
                        highlightColor={isDark ? 'rgba(45, 212, 191, 0.16)' : 'rgba(13, 148, 136, 0.12)'}
                        textColor={isDark ? '#f1f5f9' : '#0f172a'}
                        size="md"
                        radius={10}
                        menuWidth={160}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Degree Goal
                      </div>
                      <GlideSelect
                        ariaLabel="Degree goal"
                        options={[
                          { value: 'bachelors', label: "Bachelor's (4 yr)" },
                          { value: 'associates', label: "Associate's (2 yr)" },
                          { value: 'masters', label: "Master's (2 yr)" },
                        ]}
                        value={degreeType}
                        onChange={(v) => setDegreeType(v as DegreeType)}
                        accentColor={isDark ? '#2dd4bf' : '#0d9488'}
                        surfaceColor={isDark ? '#0b1220' : '#ffffff'}
                        highlightColor={isDark ? 'rgba(45, 212, 191, 0.16)' : 'rgba(13, 148, 136, 0.12)'}
                        textColor={isDark ? '#f1f5f9' : '#0f172a'}
                        size="md"
                        radius={10}
                        menuWidth={220}
                      />
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                      Choose a real U.S. college
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      Powered live by the GradBuddy IPEDS directory ({colleges.length.toLocaleString()} institutions loaded).
                    </p>
                  </div>

                  {collegesLoading && (
                    <div className="flex justify-center py-4">
                      <LatticeLoader label="Loading live colleges" color={isDark ? '#2dd4bf' : '#0d9488'} cellSize={5} gap={3} />
                    </div>
                  )}

                  {collegesError && (
                    <div className="rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-3">
                      <span>{collegesError}</span>
                      <button
                        type="button"
                        onClick={onRetryColleges}
                        className="font-semibold underline shrink-0 cursor-pointer"
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/90 px-3.5 py-2.5 focus-within:border-teal-500">
                      <Search className="w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        value={collegeQuery}
                        onChange={(e) => setCollegeQuery(e.target.value)}
                        placeholder="Search by school name, city, or state…"
                        className="w-full bg-transparent text-sm text-slate-900 dark:text-white outline-none"
                      />
                    </div>

                    {selectedCollege && (
                      <div className="rounded-xl border border-teal-500/40 bg-teal-50 dark:bg-teal-500/10 px-4 py-3 flex items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-teal-900 dark:text-teal-200">
                            {selectedCollege.name}
                          </div>
                          <div className="text-[11px] font-mono text-teal-700 dark:text-teal-300">
                            {selectedCollege.city}, {selectedCollege.state} · {selectedCollege.sector} · IPEDS #{selectedCollege.unit_id}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedCollege(null)}
                          className="text-xs underline text-teal-700 dark:text-teal-300 cursor-pointer"
                        >
                          Change
                        </button>
                      </div>
                    )}

                    {!selectedCollege && matches.length > 0 && (
                      <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/70">
                        {matches.map((c) => (
                          <button
                            key={c.unit_id}
                            type="button"
                            onClick={() => void pickCollege(c)}
                            className="w-full px-4 py-2.5 text-left hover:bg-teal-50 dark:hover:bg-teal-500/10 transition-colors cursor-pointer"
                          >
                            <div className="text-sm font-medium text-slate-900 dark:text-white">{c.name}</div>
                            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                              {c.city}, {c.state} · {c.sector}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {selectedCollege && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Target Major
                      </div>
                      {loadingMajors ? (
                        <div className="py-2 text-xs text-slate-500">Loading real majors from GradBuddy…</div>
                      ) : majorError ? (
                        <div className="text-xs text-rose-600 dark:text-rose-300">{majorError}</div>
                      ) : (
                        <GlideSelect
                          ariaLabel="Target major"
                          options={majors.slice(0, 80).map((m) => ({ value: m.cip_code, label: m.name }))}
                          value={selectedMajorCip}
                          onChange={(val, opt) => {
                            setSelectedMajorCip(val);
                            setSelectedMajorName(typeof opt.label === 'string' ? opt.label : '');
                          }}
                          accentColor={isDark ? '#2dd4bf' : '#0d9488'}
                          surfaceColor={isDark ? '#0b1220' : '#ffffff'}
                          highlightColor={isDark ? 'rgba(45, 212, 191, 0.16)' : 'rgba(13, 148, 136, 0.12)'}
                          textColor={isDark ? '#f1f5f9' : '#0f172a'}
                          size="md"
                          radius={10}
                          menuWidth={360}
                        />
                      )}
                    </div>
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                      Enter your real baseline numbers
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      These stay private on your device and are only sent to plan.gradbuddy.io to compute your plan.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label htmlFor="ob-income" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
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
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div>
                      <label htmlFor="ob-parent" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Parent Contribution / yr ($)
                      </label>
                      <input
                        id="ob-parent"
                        type="number"
                        min={0}
                        value={parentContribution}
                        onChange={(e) => setParentContribution(e.target.value)}
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div>
                      <label htmlFor="ob-work" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Student Work Income / yr ($)
                      </label>
                      <input
                        id="ob-work"
                        type="number"
                        min={0}
                        value={workContribution}
                        onChange={(e) => setWorkContribution(e.target.value)}
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div>
                      <label htmlFor="ob-hours" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Scholarship Application Hours
                      </label>
                      <input
                        id="ob-hours"
                        type="number"
                        min={0}
                        max={80}
                        value={hoursBudget}
                        onChange={(e) => setHoursBudget(e.target.value)}
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="text-xs font-medium text-slate-700 dark:text-slate-300">Housing</div>
                      <GlideSelect
                        ariaLabel="Housing"
                        options={[
                          { value: 'on_campus', label: 'On-Campus' },
                          { value: 'off_campus_not_with_family', label: 'Off-Campus' },
                          { value: 'off_campus_with_family', label: 'With Family' },
                        ]}
                        value={housing}
                        onChange={(v) => setHousing(v as HousingOption)}
                        accentColor={isDark ? '#2dd4bf' : '#0d9488'}
                        surfaceColor={isDark ? '#0b1220' : '#ffffff'}
                        highlightColor={isDark ? 'rgba(45, 212, 191, 0.16)' : 'rgba(13, 148, 136, 0.12)'}
                        textColor={isDark ? '#f1f5f9' : '#0f172a'}
                        size="md"
                        radius={10}
                        menuWidth={200}
                      />
                    </div>
                  </div>
                </div>
              )}

              {formError && (
                <div className="rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-200">
                  {formError}
                </div>
              )}

              {/* Stepper Buttons */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  disabled={step === 1}
                  onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s))}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>

                {step < 3 ? (
                  <SpecularButton
                    size="sm"
                    tint={isDark ? '#14b8a6' : '#0d9488'}
                    tintOpacity={isDark ? 0.34 : 0.94}
                    textColor="#ffffff"
                    radius={999}
                    onClick={() => {
                      setFormError('');
                      if (step === 2 && !selectedCollege) {
                        setFormError('Select a real college to continue.');
                        return;
                      }
                      setStep((s) => (s + 1) as 1 | 2 | 3);
                    }}
                  >
                    Continue <ArrowRight className="w-4 h-4" />
                  </SpecularButton>
                ) : (
                  <SpecularButton
                    size="sm"
                    tint={isDark ? '#14b8a6' : '#0d9488'}
                    tintOpacity={isDark ? 0.34 : 0.94}
                    textColor="#ffffff"
                    radius={999}
                    onClick={finishSetup}
                  >
                    Open My Workspace <ArrowRight className="w-4 h-4" />
                  </SpecularButton>
                )}
              </div>
            </div>
          </BorderGlow>
        </div>
      </main>
    </div>
  );
}
