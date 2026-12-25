import { useCallback, useEffect, useMemo, useState } from 'react';
import { Moon, Sun, Building2 } from 'lucide-react';
import ClickSpark from '@/components/reactbits/ClickSpark';
import PillNav from '@/components/reactbits/PillNav';
import StatusMark from '@/components/reactbits/StatusMark';
import SwipeToast from '@/components/reactbits/SwipeToast';
import { ActivitySettingsView } from '@/components/ActivitySettingsView';
import { AppealCommunityView } from '@/components/AppealCommunityView';
import { AuthPage } from '@/components/AuthPage';
import { BrandLogo } from '@/components/BrandLogo';
import { CompareView } from '@/components/CompareView';
import { KnapsackLabView } from '@/components/KnapsackLabView';
import { LandingPage } from '@/components/LandingPage';
import { OnboardingPage } from '@/components/OnboardingPage';
import { PlannerView } from '@/components/PlannerView';
import {
  createActivityEntry,
  createEmptyWorkspace,
  deleteAccountData,
  getActiveSession,
  loadWorkspace,
  markOnboardingComplete,
  saveWorkspace,
  signOutSession,
  type AuthSession,
  type UserWorkspace,
} from '@/lib/auth';
import { formatCurrency, formatMonthsToYears } from '@/lib/format';
import {
  checkGradBuddyHealth,
  fetchGradBuddyPlan,
  loadAllColleges,
  loadMajorsForCollege,
} from '@/lib/gradbuddyClient';
import { computeTransferSavings, solveScholarshipKnapsack } from '@/lib/knapsack';
import { useTheme } from '@/lib/theme';
import type {
  ActivityEntry,
  CollegeItem,
  GradBuddyPlanResult,
  MajorItem,
  OfferScenario,
  ScholarshipItem,
  StudentProfile,
} from '@/types/gradbuddy';

type PublicView = 'landing' | 'login' | 'signup';
type AppTab = 'planner' | 'knapsack' | 'compare' | 'appeal' | 'activity';

export default function App() {
  const { theme, isDark, toggleTheme } = useTheme();
  const [session, setSession] = useState<AuthSession | null>(() => getActiveSession());
  const [publicView, setPublicView] = useState<PublicView>('landing');
  const [activeTab, setActiveTab] = useState<AppTab>('planner');

  const [workspace, setWorkspace] = useState<UserWorkspace>(() => {
    const active = getActiveSession();
    return active ? loadWorkspace(active.userId) : createEmptyWorkspace();
  });

  const [colleges, setColleges] = useState<CollegeItem[]>([]);
  const [collegesLoading, setCollegesLoading] = useState(false);
  const [collegesError, setCollegesError] = useState<string | null>(null);
  const [majors, setMajors] = useState<MajorItem[]>([]);
  const [apiStatus, setApiStatus] = useState<'checking' | 'live' | 'offline'>('checking');

  const [plan, setPlan] = useState<GradBuddyPlanResult | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);
  const [loadingPlan, setLoadingPlan] = useState(false);

  const [toast, setToast] = useState<{ open: boolean; title: string; description: string }>({
    open: false,
    title: '',
    description: '',
  });

  const notify = useCallback((title: string, description: string) => {
    setToast({ open: false, title: '', description: '' });
    requestAnimationFrame(() => setToast({ open: true, title, description }));
  }, []);

  const persistWorkspace = useCallback(
    (updater: (prev: UserWorkspace) => UserWorkspace) => {
      setWorkspace((prev) => {
        const next = updater(prev);
        if (session) {
          saveWorkspace(session.userId, next);
        }
        return next;
      });
    },
    [session]
  );

  const logAction = useCallback(
    (type: ActivityEntry['type'], title: string, detail: string) => {
      persistWorkspace((prev) => ({
        ...prev,
        activity: [createActivityEntry(type, title, detail), ...prev.activity].slice(0, 100),
      }));
    },
    [persistWorkspace]
  );

  const fetchCollegesDirectory = useCallback(async () => {
    setCollegesLoading(true);
    setCollegesError(null);
    try {
      const list = await loadAllColleges();
      setColleges(list);
      setApiStatus('live');
    } catch (err) {
      setCollegesError(err instanceof Error ? err.message : 'Unable to reach GradBuddy college directory.');
      setApiStatus('offline');
    } finally {
      setCollegesLoading(false);
    }
  }, []);

  // Load real API health + live college directory on mount (zero fake data)
  useEffect(() => {
    let active = true;
    (async () => {
      const health = await checkGradBuddyHealth();
      if (!active) return;
      setApiStatus(health.ok ? 'live' : 'offline');
      await fetchCollegesDirectory();
    })();
    return () => {
      active = false;
    };
  }, [fetchCollegesDirectory]);

  // Load real majors when active profile changes
  const profile = workspace.profile;
  useEffect(() => {
    if (!profile?.collegeId) return;
    let active = true;
    loadMajorsForCollege(profile.collegeId, profile.degreeType)
      .then((list) => {
        if (active) setMajors(list);
      })
      .catch(() => {
        if (active) setMajors([]);
      });
    return () => {
      active = false;
    };
  }, [profile?.collegeId, profile?.degreeType]);

  // Solve user's REAL knapsack (empty by default until user adds awards)
  const knapsack = useMemo(
    () =>
      solveScholarshipKnapsack({
        items: workspace.scholarships,
        hoursBudget: profile?.hoursBudget ?? 0,
        degreeYears: profile?.graduationYears ?? 4,
        activeTags: [],
        lockedIds: workspace.lockedIds,
        excludedIds: workspace.excludedIds,
        riskMode: profile?.riskMode ?? 'balanced',
      }),
    [workspace.scholarships, workspace.lockedIds, workspace.excludedIds, profile?.hoursBudget, profile?.graduationYears, profile?.riskMode]
  );

  const runLivePlan = useCallback(
    async (targetProfile: StudentProfile, annualExtra: number, announce = true) => {
      setLoadingPlan(true);
      setPlanError(null);
      try {
        const result = await fetchGradBuddyPlan(targetProfile, annualExtra);
        setPlan(result);
        setApiStatus('live');
        if (announce) {
          notify('Live GradBuddy Plan Ready', `${result.collegeName} (${result.majorName}) solved via ${result.engine}.`);
          logAction('plan', 'Ran live GradBuddy plan', `${result.collegeName} · ${result.majorName} (${formatCurrency(result.totalBorrowed)} borrowed)`);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to reach plan.gradbuddy.io';
        setPlanError(msg);
        setApiStatus('offline');
        if (announce) {
          notify('Live API request failed', msg);
        }
      } finally {
        setLoadingPlan(false);
      }
    },
    [notify, logAction]
  );

  const handleAuthenticated = useCallback((nextSession: AuthSession) => {
    setSession(nextSession);
    setWorkspace(loadWorkspace(nextSession.userId));
    setPlan(null);
    setPlanError(null);
    setActiveTab('planner');
  }, []);

  const handleOnboardingComplete = useCallback(
    (initialProfile: StudentProfile) => {
      if (!session) return;
      const updated = markOnboardingComplete(session.userId);
      if (updated) setSession(updated);
      // Zero fake activity/scholarships/offers — ONLY record the real onboarding setup completion
      const fresh = createEmptyWorkspace();
      fresh.profile = initialProfile;
      fresh.activity = [
        createActivityEntry(
          'onboarding',
          'Completed onboarding',
          `Set target school to ${initialProfile.collegeName} (${initialProfile.majorName}).`
        ),
      ];
      saveWorkspace(session.userId, fresh);
      setWorkspace(fresh);
      setPlan(null);
      setPlanError(null);
      setActiveTab('planner');
      notify('Workspace created!', 'Click "Calculate Live Plan" or add your real scholarships.');
    },
    [session, notify]
  );

  const handleSignOut = useCallback(() => {
    signOutSession();
    setSession(null);
    setWorkspace(createEmptyWorkspace());
    setPlan(null);
    setPlanError(null);
    setMajors([]);
    setPublicView('landing');
  }, []);

  const handleUpdateProfile = useCallback(
    (patch: Partial<StudentProfile>) => {
      persistWorkspace((prev) =>
        prev.profile ? { ...prev, profile: { ...prev.profile, ...patch } } : prev
      );
    },
    [persistWorkspace]
  );

  const handleSelectCollege = useCallback(
    (c: CollegeItem) => {
      handleUpdateProfile({
        collegeId: c.unit_id,
        collegeName: c.name,
        collegeState: c.state || profile?.collegeState || 'TX',
        housing:
          c.default_housing === 'on_campus' ||
          c.default_housing === 'off_campus_not_with_family' ||
          c.default_housing === 'off_campus_with_family'
            ? c.default_housing
            : profile?.housing ?? 'on_campus',
      });
      setPlan(null);
      notify('School updated', `Click "Calculate Live Plan" to run live numbers for ${c.name}.`);
    },
    [handleUpdateProfile, profile?.collegeState, profile?.housing, notify]
  );

  const handleAddScholarship = useCallback(
    (item: ScholarshipItem) => {
      persistWorkspace((prev) => ({
        ...prev,
        scholarships: [item, ...prev.scholarships],
        activity: [
          createActivityEntry('scholarship', 'Added scholarship', `${item.name} (${formatCurrency(item.annualAmount)}/yr, ${item.effortHours}h)`),
          ...prev.activity,
        ].slice(0, 100),
      }));
      notify('Scholarship added', `${item.name} packed into your solver.`);
    },
    [persistWorkspace, notify]
  );

  const handleImportScholarships = useCallback(
    (items: ScholarshipItem[]) => {
      persistWorkspace((prev) => ({
        ...prev,
        scholarships: [...items, ...prev.scholarships],
        activity: [
          createActivityEntry('scholarship', `Imported ${items.length} scholarships`, 'Uploaded from CSV file'),
          ...prev.activity,
        ].slice(0, 100),
      }));
      notify('CSV imported', `Added ${items.length} real opportunities to your knapsack.`);
    },
    [persistWorkspace, notify]
  );

  const handleDeleteScholarship = useCallback(
    (id: string) => {
      persistWorkspace((prev) => ({
        ...prev,
        scholarships: prev.scholarships.filter((s) => s.id !== id),
        lockedIds: prev.lockedIds.filter((x) => x !== id),
        excludedIds: prev.excludedIds.filter((x) => x !== id),
      }));
      notify('Scholarship removed', 'Recalculated your optimal knapsack.');
    },
    [persistWorkspace, notify]
  );

  const handleToggleLock = useCallback(
    (id: string) => {
      persistWorkspace((prev) => ({
        ...prev,
        lockedIds: prev.lockedIds.includes(id)
          ? prev.lockedIds.filter((x) => x !== id)
          : [...prev.lockedIds, id],
        excludedIds: prev.excludedIds.filter((x) => x !== id),
      }));
    },
    [persistWorkspace]
  );

  const handleToggleExclude = useCallback(
    (id: string) => {
      persistWorkspace((prev) => ({
        ...prev,
        excludedIds: prev.excludedIds.includes(id)
          ? prev.excludedIds.filter((x) => x !== id)
          : [...prev.excludedIds, id],
        lockedIds: prev.lockedIds.filter((x) => x !== id),
      }));
    },
    [persistWorkspace]
  );

  const handleSaveOffer = useCallback(() => {
    if (!plan || !profile) return;
    if (workspace.offers.length >= 4) {
      notify('Comparison full', 'Remove one saved offer before adding another.');
      return;
    }
    const shortSchool = profile.collegeName.replace(/^The\s+/i, '');
    const transferEst = profile.transferTwoPlusTwo
      ? Math.round(computeTransferSavings(plan.tuition, plan.roomAndBoard, plan.annualGrants).netSavings * 0.65)
      : 0;
    const scenario: OfferScenario = {
      id: `${profile.collegeId}-${profile.majorCip}-${Date.now()}`,
      label: shortSchool,
      profile: { ...profile },
      plan,
      knapsackSavings: knapsack.totalExpectedSavings,
      netBorrowedAfterStack: Math.max(0, plan.totalBorrowed - transferEst),
    };
    persistWorkspace((prev) => ({
      ...prev,
      offers: [...prev.offers, scenario],
      activity: [
        createActivityEntry('offer', 'Saved offer to compare', `${shortSchool} (${formatCurrency(scenario.netBorrowedAfterStack)} net borrowed)`),
        ...prev.activity,
      ].slice(0, 100),
    }));
    notify('Saved offer', `${shortSchool} added to Compare (${workspace.offers.length + 1}/4).`);
  }, [plan, profile, workspace.offers.length, knapsack.totalExpectedSavings, persistWorkspace, notify]);

  // Editorial crisp background (warm paper alabaster in light mode, deep obsidian in dark mode — zero neon AI blobs)
  const backdrop = (
    <div className="pointer-events-none fixed inset-0 z-0 sk-editorial-bg" aria-hidden="true" />
  );

  // Route 1: Signed-out Landing & Auth
  if (!session) {
    return (
      <ClickSpark
        sparkColor={isDark ? ['#10b981', '#38bdf8', '#fbbf24'] : ['#0f766e', '#0369a1', '#b45309']}
        sparkCount={8}
        sparkRadius={22}
        duration={380}
      >
        <div className="relative min-h-screen flex flex-col bg-[#f7f7f5] dark:bg-[#080b10] text-slate-900 dark:text-slate-100 transition-colors duration-300">
          {backdrop}
          <div className="relative z-10 flex-1 flex flex-col">
            {publicView === 'landing' ? (
              <LandingPage apiStatus={apiStatus} onGoAuth={(mode) => setPublicView(mode)} />
            ) : (
              <AuthPage
                initialMode={publicView}
                onAuthenticated={handleAuthenticated}
                onBack={() => setPublicView('landing')}
              />
            )}
          </div>
        </div>
      </ClickSpark>
    );
  }

  // Route 2: First-time Onboarding
  if (!session.onboardingComplete || !profile) {
    return (
      <ClickSpark
        sparkColor={isDark ? ['#10b981', '#38bdf8', '#fbbf24'] : ['#0f766e', '#0369a1', '#b45309']}
        sparkCount={8}
        sparkRadius={20}
        duration={360}
      >
        <div className="relative min-h-screen flex flex-col bg-[#f7f7f5] dark:bg-[#080b10] text-slate-900 dark:text-slate-100 transition-colors duration-300">
          {backdrop}
          <div className="relative z-10 flex-1 flex flex-col">
            <OnboardingPage
              userName={session.fullName}
              colleges={colleges}
              collegesLoading={collegesLoading}
              collegesError={collegesError}
              onComplete={handleOnboardingComplete}
              onRetryColleges={() => void fetchCollegesDirectory()}
              onSignOut={handleSignOut}
            />
          </div>
        </div>
      </ClickSpark>
    );
  }

  // Route 3: Full Authenticated Real Workspace
  const navItems = [
    { label: 'Planner', href: '#planner' },
    { label: `Knapsack (${workspace.scholarships.length})`, href: '#knapsack' },
    { label: `Compare (${workspace.offers.length})`, href: '#compare' },
    { label: 'Appeal & Share', href: '#appeal' },
    { label: 'Activity', href: '#activity' },
  ];
  const navTabs: AppTab[] = ['planner', 'knapsack', 'compare', 'appeal', 'activity'];

  const heroBorrowedDisplay = plan
    ? Math.max(
        0,
        plan.totalBorrowed -
          (profile.transferTwoPlusTwo
            ? Math.round(computeTransferSavings(plan.tuition, plan.roomAndBoard, plan.annualGrants).netSavings * 0.65)
            : 0)
      )
    : null;

  return (
    <ClickSpark
      sparkColor={isDark ? ['#2dd4bf', '#38bdf8', '#fbbf24'] : ['#0d9488', '#0284c7', '#6366f1']}
      sparkCount={8}
      sparkRadius={20}
      duration={380}
    >
      <div className="relative min-h-screen flex flex-col bg-[#f7f7f5] dark:bg-[#080b10] text-slate-900 dark:text-slate-100 overflow-x-clip transition-colors duration-300">
        {backdrop}

        {/* Clean Authenticated Navbar */}
        <header className="sticky top-0 z-40 border-b border-stone-200 dark:border-slate-800/80 bg-[#f7f7f5]/90 dark:bg-[#080b10]/85 backdrop-blur-xl transition-colors duration-300">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('planner')}
              className="shrink-0 cursor-pointer"
              aria-label="ScholarKnap Home"
            >
              <BrandLogo size={34} subtitle="Funding Workspace" />
            </button>

            <div className="hidden lg:flex items-center justify-center">
              <PillNav
                key={`nav-${theme}`}
                logo={<BrandLogo size={22} showText={false} />}
                logoAlt="ScholarKnap"
                items={navItems}
                activeHref={`#${activeTab}`}
                onItemClick={(_item, idx, e) => {
                  e.preventDefault();
                  setActiveTab(navTabs[idx] ?? 'planner');
                }}
                theme={theme}
                surface="solid"
                layout="joined"
                size="sm"
                highlightColor={isDark ? '#10b981' : '#0f766e'}
                highlightTextColor={isDark ? '#022c22' : '#ffffff'}
                barColor={isDark ? '#111827' : '#ffffff'}
                textColor={isDark ? '#cbd5e1' : '#334155'}
                indicator="pill"
                hoverEffect="glide"
                collapse="never"
                ariaLabel="Primary navigation"
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden sm:inline-flex items-center gap-2 rounded-full border border-stone-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 px-3 py-1.5 shadow-sm">
                <StatusMark
                  status={apiStatus === 'checking' ? 'running' : apiStatus === 'live' ? 'done' : 'failed'}
                  doneColor={isDark ? '#10b981' : '#0f766e'}
                  errorColor="#d97706"
                  size={13}
                  strike={false}
                  label={
                    <span className="text-[11px] font-mono text-stone-700 dark:text-slate-300 whitespace-nowrap">
                      {apiStatus === 'live' ? 'GradBuddy Live' : apiStatus === 'checking' ? 'Connecting…' : 'API Offline'}
                    </span>
                  }
                />
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-stone-700 dark:text-amber-300 hover:border-teal-600/60 hover:scale-105 active:scale-95 transition-all cursor-pointer shadow-sm"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('activity')}
                className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full bg-teal-700 dark:bg-emerald-500 text-white dark:text-slate-950 text-xs font-bold uppercase shadow-sm cursor-pointer"
                title={`${session.fullName} — Account & Activity`}
                aria-label="Account & Activity"
              >
                {session.fullName.slice(0, 1)}
              </button>
            </div>
          </div>

          {/* Responsive Tablet/Mobile Tab Strip */}
          <div className="lg:hidden border-t border-stone-200 dark:border-slate-800/70 px-3 py-2 overflow-x-auto bg-white/80 dark:bg-[#080b10]/80">
            <div className="flex items-center gap-1.5 min-w-max mx-auto justify-center">
              {navTabs.map((tabId, idx) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setActiveTab(tabId)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === tabId
                      ? 'bg-teal-700 dark:bg-emerald-500 text-white dark:text-slate-950'
                      : 'text-stone-600 dark:text-slate-300 hover:bg-stone-200/70 dark:hover:bg-slate-800/80'
                  }`}
                >
                  {navItems[idx].label}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* Main Workspace (flex-1 pins footer cleanly to the bottom on EVERY page) */}
        <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-16 space-y-6">
          {/* Complete, Untruncated Active University Header Bar */}
          <div className="sk-panel rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3 min-w-0">
              <div className="h-10 w-10 rounded-xl bg-teal-700/10 dark:bg-emerald-500/15 border border-teal-700/20 dark:border-emerald-400/25 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5 text-teal-700 dark:text-emerald-400" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase tracking-widest text-stone-500 dark:text-slate-400">
                  Active Target Institution
                </div>
                <h1 className="text-base sm:text-lg font-bold text-stone-900 dark:text-white leading-snug break-words">
                  {profile.collegeName}
                </h1>
                <p className="text-xs text-stone-600 dark:text-slate-400">
                  {profile.majorName} · {profile.degreeType === 'bachelors' ? "Bachelor's" : profile.degreeType === 'associates' ? "Associate's" : "Master's"} · {profile.homeState} resident · {profile.housing.replace(/_/g, ' ')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 text-xs font-mono">
              <span className="rounded-lg bg-stone-100 dark:bg-slate-800/80 border border-stone-200 dark:border-slate-700 px-2.5 py-1 text-stone-700 dark:text-slate-300">
                IPEDS #{profile.collegeId}
              </span>
            </div>
          </div>

          {/* Compact Real KPI Summary */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Workspace metrics">
            <div className="sk-panel rounded-2xl p-4 sm:p-5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Net {profile.graduationYears}-Yr Borrowed
              </div>
              <div className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {heroBorrowedDisplay === null ? '—' : formatCurrency(heroBorrowedDisplay)}
              </div>
              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {plan ? 'Live GradBuddy calculation' : 'Run plan to compute'}
              </div>
            </div>

            <div className="sk-panel rounded-2xl p-4 sm:p-5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Knapsack Stack EV
              </div>
              <div className="mt-1.5 text-2xl sm:text-3xl font-bold text-teal-600 dark:text-teal-300 tabular-nums">
                {workspace.scholarships.length === 0 ? '—' : formatCurrency(knapsack.totalExpectedSavings)}
              </div>
              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {workspace.scholarships.length === 0 ? 'No awards added yet' : `${knapsack.selectedItems.length} of ${workspace.scholarships.length} packed`}
              </div>
            </div>

            <div className="sk-panel rounded-2xl p-4 sm:p-5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Time ROI / Hour
              </div>
              <div className="mt-1.5 text-2xl sm:text-3xl font-bold text-amber-600 dark:text-amber-300 tabular-nums">
                {knapsack.totalHoursUsed === 0 ? '—' : `${formatCurrency(knapsack.effectiveHourlyValue)}/h`}
              </div>
              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {knapsack.totalHoursUsed}h / {profile.hoursBudget}h budget
              </div>
            </div>

            <div className="sk-panel rounded-2xl p-4 sm:p-5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Est. Payoff Horizon
              </div>
              <div className="mt-1.5 text-2xl sm:text-3xl font-bold text-sky-600 dark:text-sky-300 tabular-nums">
                {plan ? formatMonthsToYears(heroBorrowedDisplay === 0 ? 0 : plan.repaymentMonths) : '—'}
              </div>
              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {plan ? `Start ${formatCurrency(plan.startingIncome)}/yr` : 'Waiting for live plan'}
              </div>
            </div>
          </section>

          <div key={activeTab} className="sk-view-enter">
          {activeTab === 'planner' && (
            <PlannerView
              profile={profile}
              colleges={colleges}
              majors={majors}
              plan={plan}
              planError={planError}
              knapsack={knapsack}
              loadingPlan={loadingPlan}
              onUpdateProfile={handleUpdateProfile}
              onSelectCollege={handleSelectCollege}
              onSaveOffer={handleSaveOffer}
              onRunLiveRefresh={() => void runLivePlan(profile, knapsack.annualEquivalentGrant, true)}
            />
          )}

          {activeTab === 'knapsack' && (
            <KnapsackLabView
              profile={profile}
              knapsack={knapsack}
              catalog={workspace.scholarships}
              baseBorrowed={plan ? plan.totalBorrowed + knapsack.totalExpectedSavings : 0}
              startingIncome={plan?.startingIncome ?? 60000}
              lockedIds={workspace.lockedIds}
              excludedIds={workspace.excludedIds}
              onHoursChange={(hours) => handleUpdateProfile({ hoursBudget: Math.round(hours) })}
              onRiskModeChange={(riskMode) => handleUpdateProfile({ riskMode })}
              onToggleLock={handleToggleLock}
              onToggleExclude={handleToggleExclude}
              onAddScholarship={handleAddScholarship}
              onImportScholarships={handleImportScholarships}
              onDeleteScholarship={handleDeleteScholarship}
            />
          )}

          {activeTab === 'compare' && (
            <CompareView
              offers={workspace.offers}
              onSaveCurrentOffer={handleSaveOffer}
              onRemoveOffer={(id) =>
                persistWorkspace((prev) => ({ ...prev, offers: prev.offers.filter((o) => o.id !== id) }))
              }
              onClearAll={() => {
                persistWorkspace((prev) => ({ ...prev, offers: [] }));
                notify('Cleared offers', 'All saved comparisons removed.');
              }}
            />
          )}

          {activeTab === 'appeal' && (
            <AppealCommunityView
              profile={profile}
              userName={session.fullName}
              plan={plan}
              knapsack={knapsack}
              onNotify={notify}
              onLogAction={logAction}
            />
          )}

          {activeTab === 'activity' && (
            <ActivitySettingsView
              session={session}
              workspace={workspace}
              onClearActivity={() => {
                persistWorkspace((prev) => ({ ...prev, activity: [] }));
                notify('Activity cleared', 'Your timeline is now empty.');
              }}
              onResetWorkspace={() => {
                persistWorkspace((prev) => ({
                  ...createEmptyWorkspace(),
                  profile: prev.profile,
                }));
                setPlan(null);
                notify('Workspace reset', 'All scholarships, offers, and activity were cleared.');
              }}
              onSignOut={handleSignOut}
              onDeleteAccount={() => {
                deleteAccountData(session.userId);
                setSession(null);
                setWorkspace(createEmptyWorkspace());
                setPlan(null);
                setPlanError(null);
                setMajors([]);
                setPublicView('landing');
              }}
              onNotify={notify}
            />
          )}
          </div>
        </main>

        <footer className="relative z-10 mt-auto border-t border-stone-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#080b10]/90 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <BrandLogo size={20} />
              <span>· Built for Cosmo Hacks 2026</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <span>Live Data: plan.gradbuddy.io</span>
              <span>Zero tracking · Local-first private workspace</span>
            </div>
          </div>
        </footer>

        <div className="fixed bottom-5 right-5 z-50 pointer-events-none max-w-[calc(100vw-2.5rem)]">
          <div className="pointer-events-auto">
            <SwipeToast
              open={toast.open}
              title={toast.title}
              description={toast.description}
              background={isDark ? '#0b1220' : '#ffffff'}
              color={isDark ? '#f8fafc' : '#0f172a'}
              fuseColor={isDark ? '#2dd4bf' : '#0d9488'}
              duration={3400}
              onClose={() => setToast((t) => ({ ...t, open: false }))}
            />
          </div>
        </div>
      </div>
    </ClickSpark>
  );
}
