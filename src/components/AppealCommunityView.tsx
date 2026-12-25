import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileText, Share2, Users } from 'lucide-react';
import BorderGlow from '@/components/reactbits/BorderGlow';
import FuseButton from '@/components/reactbits/FuseButton';
import GlideSelect from '@/components/reactbits/GlideSelect';
import SpecularButton from '@/components/reactbits/SpecularButton';
import SpotlightCard from '@/components/reactbits/SpotlightCard';
import SquishSwitch from '@/components/reactbits/SquishSwitch';
import Stepper, { Step } from '@/components/reactbits/Stepper';
import { generateAppealLetter } from '@/lib/appealLetter';
import { downloadTextFile, formatCurrency } from '@/lib/format';
import { encodeShareHash } from '@/lib/shareState';
import { useTheme } from '@/lib/theme';
import type { AppealInput, GradBuddyPlanResult, KnapsackResult, StudentProfile } from '@/types/gradbuddy';

interface AppealCommunityViewProps {
  profile: StudentProfile;
  userName: string;
  plan: GradBuddyPlanResult | null;
  knapsack: KnapsackResult;
  onNotify: (title: string, description: string) => void;
  onLogAction: (type: 'appeal' | 'share', title: string, detail: string) => void;
}

export function AppealCommunityView({
  profile,
  userName,
  plan,
  knapsack,
  onNotify,
  onLogAction,
}: AppealCommunityViewProps) {
  const { theme, isDark } = useTheme();
  const [studentName, setStudentName] = useState(userName);
  const [circumstance, setCircumstance] = useState<AppealInput['circumstance']>('family-income-change');
  const [competingSchool, setCompetingSchool] = useState('');
  const [competingNetPrice, setCompetingNetPrice] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [includeIncomeInShare, setIncludeIncomeInShare] = useState(false);
  const [copiedLetter, setCopiedLetter] = useState(false);

  const annualNetPrice = plan
    ? Math.max(0, plan.tuition + plan.roomAndBoard + plan.otherExpenses - plan.annualGrants)
    : 0;
  const peerPriceNum = Math.max(0, Number(competingNetPrice) || 0);
  const netPriceGap =
    circumstance === 'competing-offer' && peerPriceNum > 0
      ? Math.max(0, annualNetPrice - peerPriceNum)
      : Math.max(0, Math.round(annualNetPrice * 0.22));

  const letter = useMemo(
    () =>
      generateAppealLetter({
        studentName,
        recipientOffice: 'Office of Student Financial Aid',
        collegeName: plan?.collegeName ?? profile.collegeName,
        netPriceGap,
        competingOfferSchool: competingSchool,
        competingOfferNetPrice: peerPriceNum,
        circumstance,
        additionalNotes,
        externalScholarshipsTotal: knapsack.totalExpectedSavings,
      }),
    [studentName, plan?.collegeName, profile.collegeName, netPriceGap, competingSchool, peerPriceNum, circumstance, additionalNotes, knapsack.totalExpectedSavings]
  );

  const shareUrl = useMemo(() => {
    try {
      const hash = encodeShareHash({
        v: 1,
        div: profile.division,
        cid: /^\d{1,12}$/.test(profile.collegeId) ? profile.collegeId : '228778',
        cname: profile.collegeName.slice(0, 120),
        cstate: profile.collegeState.slice(0, 2),
        cip: profile.majorCip.slice(0, 10),
        mname: profile.majorName.slice(0, 100),
        deg: profile.degreeType,
        hs: profile.homeState.slice(0, 2),
        hou: profile.housing,
        yrs: Math.max(1, Math.min(6, Math.round(profile.graduationYears))),
        hb: Math.max(0, Math.min(80, profile.hoursBudget)),
        t22: profile.transferTwoPlusTwo,
        tags: profile.eligibilityTags.slice(0, 8),
        rm: profile.riskMode,
        ...(includeIncomeInShare ? { inc: Math.max(0, Math.min(2_000_000, profile.familyIncome)) } : {}),
      });
      return `${window.location.origin}${window.location.pathname}${hash}`;
    } catch {
      return `${window.location.origin}${window.location.pathname}`;
    }
  }, [profile, includeIncomeInShare]);

  async function copyText(text: string, label: string, actionType: 'appeal' | 'share') {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`${label} copied`, 'Ready to paste directly into email or counselor notes.');
      onLogAction(actionType, `${label} copied`, `Prepared for ${profile.collegeName}`);
      if (label === 'Appeal letter') {
        setCopiedLetter(true);
        setTimeout(() => setCopiedLetter(false), 1800);
      }
    } catch {
      onNotify('Copy blocked by browser', 'Use the Download .txt button or select the text manually.');
    }
  }

  const inputCls =
    'w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950/85 px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-teal-500';

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <SpotlightCard theme={theme} className="sk-panel rounded-2xl xl:col-span-5 p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-teal-600 dark:text-teal-300">
              <FileText className="w-3.5 h-3.5" />
              Financial Aid Appeal Studio
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Draft your aid appeal letter</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {plan
                ? `Grounded in your live GradBuddy net price for ${plan.collegeName}.`
                : 'Run a live plan in the Planner tab to auto-fill exact annual net-price figures.'}
            </p>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="appeal-name" className="block text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 mb-1">
                Student Name
              </label>
              <input id="appeal-name" type="text" maxLength={80} value={studentName} onChange={(e) => setStudentName(e.target.value)} className={inputCls} />
            </div>

            <div>
              <div className="text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 mb-1">Primary Reason</div>
              <GlideSelect
                ariaLabel="Appeal reason"
                options={[
                  { value: 'family-income-change', label: 'Household Income Change' },
                  { value: 'competing-offer', label: 'Stronger Competing Offer' },
                  { value: 'medical-or-caregiving', label: 'Medical / Caregiving Costs' },
                  { value: 'first-gen-work-gap', label: 'First-Gen Borrowing Strain' },
                ]}
                value={circumstance}
                onChange={(v) => setCircumstance(v as AppealInput['circumstance'])}
                accentColor={isDark ? '#2dd4bf' : '#0d9488'}
                surfaceColor={isDark ? '#0b1220' : '#ffffff'}
                highlightColor={isDark ? 'rgba(45, 212, 191, 0.16)' : 'rgba(13, 148, 136, 0.12)'}
                textColor={isDark ? '#f1f5f9' : '#0f172a'}
                size="sm"
                radius={10}
                menuWidth={260}
              />
            </div>

            {circumstance === 'competing-offer' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="competing-school" className="block text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 mb-1">
                    Peer School Name
                  </label>
                  <input
                    id="competing-school"
                    type="text"
                    maxLength={80}
                    value={competingSchool}
                    onChange={(e) => setCompetingSchool(e.target.value)}
                    placeholder="Enter actual school"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="competing-price" className="block text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 mb-1">
                    Peer Net / yr ($)
                  </label>
                  <input
                    id="competing-price"
                    type="number"
                    min={0}
                    max={120000}
                    value={competingNetPrice}
                    onChange={(e) => setCompetingNetPrice(e.target.value)}
                    placeholder="0"
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="appeal-notes" className="block text-[11px] font-mono uppercase text-slate-500 dark:text-slate-400 mb-1">
                Supporting Context
              </label>
              <textarea
                id="appeal-notes"
                rows={3}
                maxLength={600}
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                placeholder="Add documented facts (part-time work, sibling tuition, receipts)…"
                className={`${inputCls} resize-none`}
              />
            </div>

            <div className="rounded-xl bg-teal-50 dark:bg-teal-400/10 border border-teal-200 dark:border-teal-400/20 px-3.5 py-2.5 text-xs text-teal-900 dark:text-teal-100">
              Current annual gap estimate: <strong className="font-mono">{formatCurrency(netPriceGap)}/yr</strong> · Your scholarship stack:{' '}
              <strong className="font-mono">{formatCurrency(knapsack.totalExpectedSavings)}</strong>
            </div>
          </div>
        </SpotlightCard>

        <BorderGlow
          glowColor="166 58 34"
          backgroundColor={isDark ? '#0e131b' : '#ffffff'}
          borderRadius={22}
          colors={isDark ? ['#10b981', '#0ea5e9'] : ['#0f766e', '#0369a1']}
          fillOpacity={isDark ? 0.16 : 0.05}
          className="xl:col-span-7"
        >
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">Live Draft Preview</h3>
              <div className="flex flex-wrap items-center gap-2">
                <SpecularButton
                  size="sm"
                  tint={isDark ? '#14b8a6' : '#0d9488'}
                  tintOpacity={isDark ? 0.34 : 0.94}
                  textColor="#ffffff"
                  onClick={() => void copyText(letter, 'Appeal letter', 'appeal')}
                >
                  {copiedLetter ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedLetter ? 'Copied!' : 'Copy Letter'}
                </SpecularButton>
                <FuseButton
                  label="Download .txt"
                  undoLabel="Cancel"
                  doneLabel="Saved!"
                  icon={<Download className="w-3.5 h-3.5" />}
                  size="sm"
                  radius={10}
                  background={isDark ? '#1e293b' : '#e2e8f0'}
                  color={isDark ? '#f1f5f9' : '#0f172a'}
                  fuseColor={isDark ? '#2dd4bf' : '#0d9488'}
                  undoWindow={1200}
                  onCommit={() => {
                    downloadTextFile(`appeal-${profile.collegeId}.txt`, letter);
                    onNotify('Downloaded appeal draft', `Saved appeal-${profile.collegeId}.txt locally.`);
                    onLogAction('appeal', 'Downloaded appeal letter', `appeal-${profile.collegeId}.txt`);
                  }}
                />
              </div>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950/85 border border-slate-200 dark:border-slate-800 rounded-xl p-5 max-h-[380px] overflow-y-auto">
              {letter}
            </pre>
          </div>
        </BorderGlow>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <SpotlightCard theme={theme} className="sk-panel rounded-2xl xl:col-span-5 p-5 sm:p-6 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-sky-600 dark:text-sky-300">
            <Share2 className="w-3.5 h-3.5" />
            Privacy-First Community Share
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Share with a counselor, parent, or mentor
          </h3>
          <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-100 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3.5">
            <div>
              <div className="text-xs font-medium text-slate-900 dark:text-white">Include family income in link</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Off by default for privacy</div>
            </div>
            <SquishSwitch
              checked={includeIncomeInShare}
              onChange={setIncludeIncomeInShare}
              ariaLabel="Include family income in share link"
              trackColor={isDark ? '#1e293b' : '#cbd5e1'}
              trackOnColor={isDark ? '#38bdf8' : '#0284c7'}
            />
          </div>
          <div className="rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-2.5 text-[11px] font-mono text-teal-700 dark:text-teal-200 break-all max-h-24 overflow-y-auto">
            {shareUrl}
          </div>
          <SpecularButton
            size="sm"
            tint={isDark ? '#38bdf8' : '#0284c7'}
            tintOpacity={isDark ? 0.25 : 0.92}
            textColor="#ffffff"
            onClick={() => void copyText(shareUrl, 'Share link', 'share')}
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Shareable Snapshot
          </SpecularButton>
        </SpotlightCard>

        <SpotlightCard theme={theme} className="sk-panel rounded-2xl xl:col-span-7 p-5 sm:p-6 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-teal-600 dark:text-teal-300">
            <Users className="w-3.5 h-3.5" />
            Student Funding Playbook
          </div>
          <Stepper
            initialStep={1}
            indicator="numbers"
            theme={theme}
            accentColor={isDark ? '#2dd4bf' : '#0d9488'}
            frame={false}
            nextButtonText="Next Step"
            onFinalStepCompleted={() => onNotify('Playbook reviewed!', 'You are ready to apply and appeal with real data.')}
          >
            <Step title="File Priority Need Aid" description="Capture federal & state grants first">
              <p className="text-sm text-slate-600 dark:text-slate-300 py-2">
                Complete FAFSA and state grant forms before national essays — priority grants recur every academic year.
              </p>
            </Step>
            <Step title="Add Real Scholarships" description="Build your personal knapsack">
              <p className="text-sm text-slate-600 dark:text-slate-300 py-2">
                Track every local, civic, and department award you qualify for in the Knapsack Lab (you currently have{' '}
                <strong className="text-teal-600 dark:text-teal-300">{knapsack.allItems.length}</strong> added).
              </p>
            </Step>
            <Step title="Compare Live Net Offers" description="Never compare sticker price">
              <p className="text-sm text-slate-600 dark:text-slate-300 py-2">
                Save up to 4 live GradBuddy plans and test commuter or 2+2 community college transfer strategies.
              </p>
            </Step>
            <Step title="Submit Your Appeal" description="Request re-evaluation with proof">
              <p className="text-sm text-slate-600 dark:text-slate-300 py-2">
                Attach competing offers or household documentation alongside the draft letter above.
              </p>
            </Step>
          </Stepper>
        </SpotlightCard>
      </div>
    </div>
  );
}
