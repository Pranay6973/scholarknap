import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Building2,
  Calculator,
  FileText,
  LogOut,
  Menu,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  User,
} from 'lucide-react';
import ClickSpark from '@/components/reactbits/ClickSpark';
import SwipeToast from '@/components/reactbits/SwipeToast';
import { ActivitySettingsView } from '@/components/ActivitySettingsView';
import { AppealCommunityView } from '@/components/AppealCommunityView';
import { AppShellSidebar, type SidebarNavGroup } from '@/components/AppShellSidebar';
import { AuthPage } from '@/components/AuthPage';
import { BrandLogo } from '@/components/BrandLogo';
import { CompareView } from '@/components/CompareView';
import { ConfirmModal } from '@/components/ConfirmModal';
import { GitHubLink } from '@/components/GitHubLink';
import { KnapsackLabView } from '@/components/KnapsackLabView';
import { LandingPage } from '@/components/LandingPage';
import { OnboardingPage } from '@/components/OnboardingPage';
import { PlannerView } from '@/components/PlannerView';
import { SharedPlanView } from '@/components/SharedPlanView';
import { SiteFooter } from '@/components/SiteFooter';
import { ThemeToggle } from '@/components/ThemeToggle';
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
  GradBuddyApiError,
  checkGradBuddyHealth,
  fetchGradBuddyPlan,
  loadAllColleges,
  loadMajorsForCollege,
} from '@/lib/gradbuddyClient';
import { computeTransferSavings, solveScholarshipKnapsack } from '@/lib/knapsack';
import { decodeShareHash, type SharePayload } from '@/lib/shareState';
import { useTheme } from '@/lib/theme';
import type {
  ActivityEntry,
  CollegeItem,
  DegreeType,
  GradBuddyPlanResult,
  MajorItem,
  OfferScenario,
  ScholarshipItem,
  StudentProfile,
} from '@/types/gradbuddy';

type PublicView = 'landing' | 'login' | 'signup';
type AppTab = 'planner' | 'knapsack' | 'compare' | 'appeal' | 'activity';

const TAB_LABELS: Record<AppTab, string> = {
  planner: 'Planner',
  knapsack: 'Knapsack Lab',
  compare: 'Compare Offers',
  appeal: 'Appeal & Share',
  activity: 'Activity & Security',
};

export default function App() {
  const { isDark } = useTheme();
  const [session, setSession] = useState<AuthSession | null>(() => getActiveSession());
  const [publicView, setPublicView] = useState<PublicView>('landing');
  const [activeTab, setActiveTab] = useState<AppTab>('planner');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmSignOutOpen, setConfirmSignOutOpen] = useState(false);
  const [sharedPlanView, setSharedPlanView] = useState<SharePayload | null>(() =>
    decodeShareHash(window.location.hash)
  );
  const [pendingSharedPlan, setPendingSharedPlan] = useState<SharePayload | null>(null);

  // Listen for #plan= share links pasted or changed in the browser URL bar
  useEffect(() => {
    const onHashChange = () => {
      const decoded = decodeShareHash(window.location.hash);
      if (decoded) setSharedPlanView(decoded);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Reset scroll cleanly whenever transitioning between top-level views or tabs
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [publicView, activeTab, session?.userId, session?.onboardingComplete, sharedPlanView]);

  const [workspace, setWorkspace] = useState<UserWorkspace>(() => {
    const active = getActiveSession();
    return active ? loadWorkspace(active.userId) : createEmptyWorkspace();
  });

  const [colleges, setColleges] = useState<CollegeItem[]>([]);
  const [collegesLoading, setCollegesLoading] = useState(false);
  const [collegesError, setCollegesError] = useState<string | null>(null);
  const [majors, setMajors] = useState<MajorItem[]>([]);
  const [apiStatus, setApiStatus] = useState<'checking' | 'live' | 'offline'>('checking');

  const [plan, setPlan] = useState<GradBuddyPlanResult | null>(() => {
    const active = getActiveSession();
    return active ? loadWorkspace(active.userId).lastPlan : null;
  });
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
        persistWorkspace((prev) => ({
          ...prev,
          lastPlan: result,
        }));
        if (announce) {
          notify('Live GradBuddy Plan Ready', `${result.collegeName} (${result.majorName}) solved via ${result.engine}.`);
          logAction('plan', 'Ran live GradBuddy plan', `${result.collegeName} · ${result.majorName} (${formatCurrency(result.totalBorrowed)} borrowed)`);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to reach plan.gradbuddy.io';
        setPlanError(msg);
        // Only flip global API status offline on genuine network/5xx errors (not HTTP 400 or school schema quirks)
        if (!(err instanceof GradBuddyApiError) || err.isNetworkError) {
          setApiStatus('offline');
        } else {
          setApiStatus('live');
        }
        if (announce) {
          notify('Could not calculate plan', msg);
        }
      } finally {
        setLoadingPlan(false);
      }
    },
    [notify, logAction, persistWorkspace]
  );

  const clearStaleHash = useCallback(() => {
    if (window.location.hash && !window.location.hash.startsWith('#plan=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  const clearHashCompletely = useCallback(() => {
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }, []);

  const buildProfileFromShare = useCallback(
    (payload: SharePayload, fallback?: StudentProfile | null): StudentProfile => ({
      division: payload.div,
      collegeId: payload.cid,
      collegeName: payload.cname,
      collegeState: payload.cstate,
      majorCip: payload.cip,
      majorName: payload.mname,
      degreeType: payload.deg,
      homeState: payload.hs,
      familyIncome: payload.inc ?? fallback?.familyIncome ?? 50000,
      housing: payload.hou,
      graduationYears: payload.yrs,
      parentContribution: fallback?.parentContribution ?? 0,
      workContribution: fallback?.workContribution ?? 0,
      hoursBudget: payload.hb,
      transferTwoPlusTwo: payload.t22,
      eligibilityTags: payload.tags,
      extraMonthlyPayment: fallback?.extraMonthlyPayment ?? 0,
      riskMode: payload.rm,
    }),
    []
  );

  const handleLoadSharedPlan = useCallback(
    (payload: SharePayload) => {
      clearHashCompletely();
      setSharedPlanView(null);
      if (!session) {
        setPendingSharedPlan(payload);
        setPublicView('signup');
        notify('Create or sign in to calculate', `Shared plan for ${payload.cname} will load automatically into your Planner.`);
        return;
      }

      const activeSession = session.onboardingComplete
        ? session
        : markOnboardingComplete(session.userId) ?? session;
      if (!session.onboardingComplete) {
        setSession(activeSession);
      }

      const nextProfile = buildProfileFromShare(payload, workspace.profile);
      const updatedWorkspace: UserWorkspace = {
        ...workspace,
        profile: nextProfile,
        lastPlan: null,
        activity: [
          createActivityEntry(
            'share',
            'Loaded shared plan snapshot',
            `${payload.cname} · ${payload.mname} (${payload.hs} resident)`
          ),
          ...workspace.activity,
        ].slice(0, 100),
      };
      saveWorkspace(activeSession.userId, updatedWorkspace);
      setWorkspace(updatedWorkspace);
      setPlan(null);
      setPlanError(null);
      setActiveTab('planner');
      notify('Shared plan loaded', `${payload.cname} (${payload.mname}) is ready in your Planner.`);
    },
    [session, workspace, buildProfileFromShare, clearHashCompletely, notify]
  );

  const handleDismissSharedPlan = useCallback(() => {
    clearHashCompletely();
    setSharedPlanView(null);
  }, [clearHashCompletely]);

  const handleAuthenticated = useCallback((nextSession: AuthSession) => {
    clearStaleHash();
    const loaded = loadWorkspace(nextSession.userId);
    if (pendingSharedPlan) {
      const updatedSession = nextSession.onboardingComplete
        ? nextSession
        : markOnboardingComplete(nextSession.userId) ?? nextSession;
      const merged: UserWorkspace = {
        ...loaded,
        profile: buildProfileFromShare(pendingSharedPlan, loaded.profile),
        lastPlan: null,
        activity: [
          createActivityEntry(
            'share',
            'Loaded shared plan snapshot',
            `${pendingSharedPlan.cname} · ${pendingSharedPlan.mname} (${pendingSharedPlan.hs} resident)`
          ),
          ...loaded.activity,
        ].slice(0, 100),
      };
      saveWorkspace(updatedSession.userId, merged);
      setSession(updatedSession);
      setWorkspace(merged);
      setPlan(null);
      setPlanError(null);
      setPendingSharedPlan(null);
      setActiveTab('planner');
      notify('Shared plan loaded', `${pendingSharedPlan.cname} is ready in your Planner.`);
      return;
    }
    setSession(nextSession);
    setWorkspace(loaded);
    setPlan(loaded.lastPlan);
    setPlanError(null);
    setActiveTab('planner');
  }, [clearStaleHash, pendingSharedPlan, buildProfileFromShare, notify]);

  const handleOnboardingComplete = useCallback(
    (initialProfile: StudentProfile) => {
      if (!session) return;
      clearStaleHash();
      const updated = markOnboardingComplete(session.userId);
      if (updated) setSession(updated);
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
    [session, notify, clearStaleHash]
  );

  const handleSignOutConfirmed = useCallback(() => {
    setConfirmSignOutOpen(false);
    clearStaleHash();
    signOutSession();
    setSession(null);
    setWorkspace(createEmptyWorkspace());
    setPlan(null);
    setPlanError(null);
    setMajors([]);
    setPublicView('landing');
  }, [clearStaleHash]);

  const requestSignOut = useCallback(() => {
    setConfirmSignOutOpen(true);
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
      const currentDeg = profile?.degreeType ?? 'bachelors';
      const nextDeg: DegreeType =
        c.degrees.length > 0 && !c.degrees.includes(currentDeg)
          ? ((c.degrees.includes('bachelors')
              ? 'bachelors'
              : c.degrees.includes('associates')
                ? 'associates'
                : c.degrees[0]) as DegreeType)
          : currentDeg;
      handleUpdateProfile({
        collegeId: c.unit_id,
        collegeName: c.name,
        collegeState: c.state || profile?.collegeState || 'TX',
        degreeType: nextDeg,
        graduationYears: nextDeg === 'bachelors' ? 4 : 2,
        housing:
          c.default_housing === 'on_campus' ||
          c.default_housing === 'off_campus_not_with_family' ||
          c.default_housing === 'off_campus_with_family'
            ? c.default_housing
            : profile?.housing ?? 'on_campus',
      });
      persistWorkspace((prev) => ({ ...prev, lastPlan: null }));
      setPlan(null);
      setPlanError(null);
      notify('School updated', `Click "Calculate Live Plan" to run live numbers for ${c.name}.`);
    },
    [handleUpdateProfile, persistWorkspace, profile?.collegeState, profile?.degreeType, profile?.housing, notify]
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

  const sparkColors = isDark ? ['#fafafa', '#38bdf8', '#10b981'] : ['#09090b', '#0369a1', '#0f766e'];

  const signOutModal = (
    <ConfirmModal
      open={confirmSignOutOpen}
      title="Are you sure you want to sign out?"
      description="Your saved scholarships, offers, and activity stay safely stored on this device. You can sign back in anytime with your email and password."
      confirmLabel="Sign Out"
      cancelLabel="Stay Signed In"
      danger
      onConfirm={handleSignOutConfirmed}
      onCancel={() => setConfirmSignOutOpen(false)}
    />
  );

  // Route 0: Shared Zero-PII Snapshot Link (#plan=...) — works signed out or signed in
  if (sharedPlanView) {
    return (
      <ClickSpark sparkColor={sparkColors} sparkCount={6} sparkRadius={18} duration={320}>
        <SharedPlanView
          payload={sharedPlanView}
          isSignedIn={Boolean(session)}
          onLoadIntoPlanner={handleLoadSharedPlan}
          onBack={handleDismissSharedPlan}
        />
      </ClickSpark>
    );
  }

  // Route 1: Signed-out Landing & Auth
  if (!session) {
    return (
      <ClickSpark sparkColor={sparkColors} sparkCount={6} sparkRadius={18} duration={320}>
        <div className="relative min-h-screen flex flex-col bg-[var(--ui-bg)] text-[var(--ui-ink)]">
          {publicView === 'landing' ? (
            <LandingPage
              apiStatus={apiStatus}
              onGoAuth={(mode) => {
                clearStaleHash();
                setPublicView(mode);
              }}
            />
          ) : (
            <AuthPage
              initialMode={publicView}
              onAuthenticated={handleAuthenticated}
              onBack={() => {
                clearStaleHash();
                setPublicView('landing');
              }}
            />
          )}
        </div>
      </ClickSpark>
    );
  }

  // Route 2: First-time Onboarding
  if (!session.onboardingComplete || !profile) {
    return (
      <ClickSpark sparkColor={sparkColors} sparkCount={6} sparkRadius={18} duration={320}>
        <div className="relative min-h-screen flex flex-col bg-[var(--ui-bg)] text-[var(--ui-ink)]">
          <OnboardingPage
            userName={session.fullName}
            colleges={colleges}
            collegesLoading={collegesLoading}
            collegesError={collegesError}
            onComplete={handleOnboardingComplete}
            onRetryColleges={() => void fetchCollegesDirectory()}
            onSignOut={requestSignOut}
          />
          {signOutModal}
        </div>
      </ClickSpark>
    );
  }

  // Route 3: Full Authenticated Real Workspace inside Exact Sidebar Shell
  const sidebarGroups: SidebarNavGroup[] = [
    {
      label: 'Workspace',
      items: [
        {
          id: 'planner',
          label: 'Planner',
          icon: <SlidersHorizontal className="h-4 w-4" />,
          active: activeTab === 'planner',
          onClick: () => setActiveTab('planner'),
        },
        {
          id: 'knapsack',
          label: 'Knapsack Lab',
          icon: <Calculator className="h-4 w-4" />,
          badge: workspace.scholarships.length,
          active: activeTab === 'knapsack',
          onClick: () => setActiveTab('knapsack'),
        },
      ],
    },
    {
      label: 'Analysis',
      items: [
        {
          id: 'compare',
          label: 'Compare Offers',
          icon: <Scale className="h-4 w-4" />,
          badge: workspace.offers.length,
          active: activeTab === 'compare',
          onClick: () => setActiveTab('compare'),
        },
        {
          id: 'appeal',
          label: 'Appeal & Share',
          icon: <FileText className="h-4 w-4" />,
          active: activeTab === 'appeal',
          onClick: () => setActiveTab('appeal'),
        },
      ],
    },
    {
      label: 'System',
      items: [
        {
          id: 'activity',
          label: 'Activity & Security',
          icon: <ShieldCheck className="h-4 w-4" />,
          badge: workspace.activity.length,
          active: activeTab === 'activity',
          onClick: () => setActiveTab('activity'),
        },
        {
          id: 'signout',
          label: 'Sign Out',
          icon: <LogOut className="h-4 w-4" />,
          onClick: requestSignOut,
        },
      ],
    },
  ];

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
    <ClickSpark sparkColor={sparkColors} sparkCount={6} sparkRadius={18} duration={320}>
      <div className="relative min-h-screen flex flex-col bg-[var(--ui-bg)] text-[var(--ui-ink)] overflow-x-clip">
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 sk-editorial-bg" />

        <AppShellSidebar
          groups={sidebarGroups}
          onLogoClick={() => setActiveTab('planner')}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="relative z-10 flex min-h-screen flex-1 flex-col lg:pl-[var(--ui-sidebar-w)] transition-[padding-left] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] min-w-0">
          {/* Fixed Architectural Header Bar */}
          <header className="sticky top-0 z-30 h-16 md:h-20 ui-divider-b bg-[var(--ui-bg)]/92 backdrop-blur-md">
            <div className="flex h-full w-full items-center justify-between gap-2 px-3 sm:px-6 lg:px-10 xl:px-12">
              <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation sidebar"
                  className="lg:hidden inline-flex h-9 w-9 items-center justify-center ui-dashed bg-[var(--ui-bg)] text-[var(--ui-ink)] hover:bg-[var(--ui-surface)] cursor-pointer shrink-0"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <div className="lg:hidden shrink-0">
                  <BrandLogo size={32} compactOnMobile />
                </div>

                <div className="hidden lg:flex items-center gap-2 font-mono text-xs min-w-0">
                  <span className="inline-flex items-center gap-1.5 ui-dashed bg-[var(--ui-surface)] px-2.5 py-1 text-[var(--ui-muted)]">
                    <button
                      type="button"
                      onClick={() => setActiveTab('planner')}
                      className="text-[var(--ui-ink)] hover:underline underline-offset-4 cursor-pointer"
                    >
                      ScholarKnap
                    </button>
                    <span className="text-[var(--ui-faint)]">/</span>
                    <span className="text-[var(--ui-ink)]">{TAB_LABELS[activeTab]}</span>
                  </span>

                  <span className="inline-flex items-center gap-1.5 border border-[var(--ui-border)] bg-[var(--ui-surface)] px-2.5 py-1 text-[11px] text-[var(--ui-muted)]">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        apiStatus === 'live'
                          ? 'bg-emerald-400'
                          : apiStatus === 'checking'
                            ? 'bg-amber-400 animate-pulse'
                            : 'bg-rose-400'
                      }`}
                    />
                    <span>
                      {apiStatus === 'live' ? 'GradBuddy Live' : apiStatus === 'checking' ? 'Connecting…' : 'API Offline'}
                    </span>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <a
                  href="https://plan.gradbuddy.io/health"
                  target="_blank"
                  rel="noreferrer noopener"
                  className="ui-btn hidden md:inline-flex h-9 items-center gap-1.5 ui-dashed bg-[var(--ui-bg)] px-2.5 font-mono text-xs text-[var(--ui-ink)] hover:bg-[var(--ui-surface)]"
                >
                  <Activity className="h-3.5 w-3.5" />
                  <span>API</span>
                </a>

                <GitHubLink />
                <ThemeToggle />

                <button
                  type="button"
                  onClick={() => setActiveTab('activity')}
                  className="ui-btn inline-flex h-9 items-center gap-1.5 rounded-[2px] bg-[var(--ui-btn-bg)] px-2.5 sm:px-3 font-mono text-xs font-medium text-[var(--ui-btn-fg)] hover:bg-[var(--ui-btn-hover)] cursor-pointer shrink-0"
                  title={`${session.fullName} — Account & Activity`}
                  aria-label="Account & Activity"
                >
                  <User className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden min-[400px]:inline max-w-[96px] sm:max-w-[140px] truncate">{session.fullName.split(' ')[0]}</span>
                </button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 w-full px-4 sm:px-6 lg:px-10 xl:px-12 pt-6 pb-16 space-y-6">
            {/* Full Untruncated Active University Header Bar */}
            <div className="bg-[var(--ui-surface)] ui-dashed ui-brackets px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3 min-w-0">
                <div className="h-10 w-10 border border-[var(--ui-border)] bg-[var(--ui-bg)] flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5 text-[var(--ui-ink)]" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase tracking-widest text-[var(--ui-faint)]">
                    Active Target Institution
                  </div>
                  <h1 className="font-mono text-base sm:text-lg font-semibold text-[var(--ui-ink)] leading-snug break-words">
                    {profile.collegeName}
                  </h1>
                  <p className="font-mono text-[11px] text-[var(--ui-muted)]">
                    {profile.majorName} · {profile.degreeType === 'bachelors' ? "Bachelor's" : profile.degreeType === 'associates' ? "Associate's" : "Master's"} · {profile.homeState} resident · {profile.housing.replace(/_/g, ' ')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 font-mono text-[11px]">
                <span className="ui-dashed bg-[var(--ui-bg)] px-2.5 py-1 text-[var(--ui-ink)]">
                  IPEDS #{profile.collegeId}
                </span>
              </div>
            </div>

            {/* Compact Real KPI Summary */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5" aria-label="Workspace metrics">
              <div className="bg-[var(--ui-surface)] ui-dashed ui-brackets p-4 sm:p-5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--ui-faint)]">
                  Net {profile.graduationYears}-Yr Borrowed
                </div>
                <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold text-[var(--ui-ink)] tabular-nums">
                  {heroBorrowedDisplay === null ? '—' : formatCurrency(heroBorrowedDisplay)}
                </div>
                <div className="mt-1 font-mono text-[10.5px] text-[var(--ui-muted)]">
                  {plan ? 'Live GradBuddy calculation' : 'Run plan to compute'}
                </div>
              </div>

              <div className="bg-[var(--ui-surface)] ui-dashed ui-brackets p-4 sm:p-5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--ui-faint)]">
                  Knapsack Stack EV
                </div>
                <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {workspace.scholarships.length === 0 ? '—' : formatCurrency(knapsack.totalExpectedSavings)}
                </div>
                <div className="mt-1 font-mono text-[10.5px] text-[var(--ui-muted)]">
                  {workspace.scholarships.length === 0 ? 'No awards added yet' : `${knapsack.selectedItems.length} of ${workspace.scholarships.length} packed`}
                </div>
              </div>

              <div className="bg-[var(--ui-surface)] ui-dashed ui-brackets p-4 sm:p-5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--ui-faint)]">
                  Time ROI / Hour
                </div>
                <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                  {knapsack.totalHoursUsed === 0 ? '—' : `${formatCurrency(knapsack.effectiveHourlyValue)}/h`}
                </div>
                <div className="mt-1 font-mono text-[10.5px] text-[var(--ui-muted)]">
                  {knapsack.totalHoursUsed}h / {profile.hoursBudget}h budget
                </div>
              </div>

              <div className="bg-[var(--ui-surface)] ui-dashed ui-brackets p-4 sm:p-5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--ui-faint)]">
                  Est. Payoff Horizon
                </div>
                <div className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold text-sky-600 dark:text-sky-400 tabular-nums">
                  {plan ? formatMonthsToYears(heroBorrowedDisplay === 0 ? 0 : plan.repaymentMonths) : '—'}
                </div>
                <div className="mt-1 font-mono text-[10.5px] text-[var(--ui-muted)]">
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
                  onSignOut={requestSignOut}
                  onDeleteAccount={() => {
                    clearStaleHash();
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

          <SiteFooter mode="app" onNavigate={(target) => setActiveTab(target as AppTab)} />
        </div>

        <div className="fixed bottom-5 right-5 z-50 pointer-events-none max-w-[calc(100vw-2.5rem)]">
          <div className="pointer-events-auto">
            <SwipeToast
              open={toast.open}
              title={toast.title}
              description={toast.description}
              background={isDark ? '#0f1012' : '#ffffff'}
              color={isDark ? '#fafafa' : '#09090b'}
              fuseColor={isDark ? '#38bdf8' : '#09090b'}
              duration={3400}
              onClose={() => setToast((t) => ({ ...t, open: false }))}
            />
          </div>
        </div>
        {signOutModal}
      </div>
    </ClickSpark>
  );
}
