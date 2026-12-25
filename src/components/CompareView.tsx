import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Scale, Trash2 } from 'lucide-react';
import FlipCard from '@/components/reactbits/FlipCard';
import HoldButton from '@/components/reactbits/HoldButton';
import SpecularButton from '@/components/reactbits/SpecularButton';
import SpotlightCard from '@/components/reactbits/SpotlightCard';
import { formatCurrency, formatMonthsToYears } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import type { OfferScenario } from '@/types/gradbuddy';

interface CompareViewProps {
  offers: OfferScenario[];
  onSaveCurrentOffer: () => void;
  onRemoveOffer: (id: string) => void;
  onClearAll: () => void;
}

export function CompareView({
  offers,
  onSaveCurrentOffer,
  onRemoveOffer,
  onClearAll,
}: CompareViewProps) {
  const { theme, isDark } = useTheme();

  const chartData = offers.map((o) => {
    const shortName = o.label.replace(/^University of /i, 'U ').replace(/ at /i, ' ');
    return {
      name: shortName.length > 22 ? `${shortName.slice(0, 20)}…` : shortName,
      grants: o.plan.annualGrants * o.profile.graduationYears,
      knapsack: o.knapsackSavings,
      borrowed: o.netBorrowedAfterStack,
      repaid: o.plan.totalRepaid,
    };
  });

  const bestOffer =
    offers.length > 0
      ? [...offers].sort((a, b) => a.netBorrowedAfterStack - b.netBorrowedAfterStack)[0]
      : null;

  const cardCls =
    'rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-[#0a101c]/90 shadow-sm dark:shadow-none';

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-teal-600 dark:text-teal-300">
            <Scale className="w-3.5 h-3.5" />
            Multi-Offer Head-to-Head Comparator
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
            Compare up to 4 Real GradBuddy Offers
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Click any card to flip between its net 4-year summary and exact Federal vs. Private loan mix.
            Use the Planner tab to switch schools or housing, then snapshot each scenario here.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SpecularButton
            size="sm"
            tint={isDark ? '#14b8a6' : '#0d9488'}
            tintOpacity={isDark ? 0.34 : 0.92}
            textColor={isDark ? '#f0fdfa' : '#ffffff'}
            disabled={offers.length >= 4}
            onClick={onSaveCurrentOffer}
          >
            {offers.length >= 4 ? 'Max 4 Saved' : '+ Save Current Offer'}
          </SpecularButton>
          {offers.length > 0 && (
            <HoldButton
              size="sm"
              holdTime={900}
              backgroundColor={isDark ? 'rgba(244, 63, 94, 0.14)' : '#ffe4e6'}
              fillColor="#f43f5e"
              textColor={isDark ? '#fda4af' : '#be123c'}
              fillTextColor="#ffffff"
              doneLabel="Cleared!"
              onHold={onClearAll}
            >
              Hold to Clear
            </HoldButton>
          )}
        </div>
      </div>

      {offers.length === 0 ? (
        <SpotlightCard theme={theme} className={`${cardCls} p-12 text-center space-y-4`}>
          <p className="text-slate-800 dark:text-slate-200 text-lg font-semibold">
            No saved offer scenarios yet
          </p>
          <p className="text-slate-500 dark:text-slate-400 text-sm max-w-md mx-auto">
            Snapshot your current GradBuddy plan above, then change schools, majors, or toggle 2+2
            community college transfer to compare real 4-year outcomes side by side.
          </p>
          <SpecularButton
            size="sm"
            tint={isDark ? '#14b8a6' : '#0d9488'}
            tintOpacity={isDark ? 0.34 : 0.92}
            textColor={isDark ? '#f0fdfa' : '#ffffff'}
            onClick={onSaveCurrentOffer}
          >
            Snapshot Active Plan
          </SpecularButton>
        </SpotlightCard>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 justify-items-center">
            {offers.map((offer) => {
              const isWinner = bestOffer?.id === offer.id && offers.length > 1;
              return (
                <div key={offer.id} className="w-full max-w-[300px] space-y-2">
                  <FlipCard
                    width={292}
                    height={316}
                    radius={20}
                    background={isDark ? 'rgba(10, 16, 28, 0.96)' : '#ffffff'}
                    color={isDark ? '#f1f5f9' : '#0f172a'}
                    tilt
                    glare
                    front={
                      <div className="h-full p-5 flex flex-col justify-between border border-slate-200 dark:border-slate-700/70 rounded-[20px]">
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                isWinner
                                  ? 'bg-teal-500/18 text-teal-700 dark:text-teal-300 border border-teal-500/40'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {isWinner ? 'LOWEST DEBT' : offer.plan.source === 'live' ? 'LIVE API' : 'ESTIMATE'}
                            </span>
                          </div>
                          <h3 className="text-base font-bold leading-snug text-slate-900 dark:text-white line-clamp-2">
                            {offer.label}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {offer.profile.majorName} · {offer.profile.housing.replace(/_/g, ' ')}
                          </p>
                        </div>

                        <div className="space-y-2.5">
                          <div>
                            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 uppercase">
                              Est. Net Borrowed
                            </div>
                            <div className="text-3xl font-bold text-teal-600 dark:text-teal-300 tabular-nums">
                              {formatCurrency(offer.netBorrowedAfterStack)}
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
                            <div>
                              <div className="text-slate-500">Start Salary</div>
                              <div className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
                                {formatCurrency(offer.plan.startingIncome)}
                              </div>
                            </div>
                            <div>
                              <div className="text-slate-500">Payoff</div>
                              <div className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
                                {formatMonthsToYears(offer.plan.repaymentMonths)}
                              </div>
                            </div>
                          </div>
                          <div className="text-[10px] text-slate-500 text-center font-mono">
                            Click card to inspect loan mix →
                          </div>
                        </div>
                      </div>
                    }
                    back={
                      <div className="h-full p-5 flex flex-col justify-between border border-teal-500/35 rounded-[20px] bg-slate-50 dark:bg-slate-950/95">
                        <div className="space-y-3">
                          <div className="text-[11px] font-mono uppercase tracking-wider text-teal-700 dark:text-teal-300">
                            Loan &amp; Aid Breakdown
                          </div>
                          <div className="space-y-1.5 text-xs">
                            <div className="flex justify-between">
                              <span className="text-slate-500 dark:text-slate-400">Annual Grants</span>
                              <span className="font-mono text-teal-600 dark:text-teal-300 tabular-nums">
                                {formatCurrency(offer.plan.annualGrants)}/yr
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500 dark:text-slate-400">Knapsack Stack</span>
                              <span className="font-mono text-sky-600 dark:text-sky-300 tabular-nums">
                                {formatCurrency(offer.knapsackSavings)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-500 dark:text-slate-400">Total Repaid</span>
                              <span className="font-mono text-amber-600 dark:text-amber-300 tabular-nums">
                                {formatCurrency(offer.plan.totalRepaid)}
                              </span>
                            </div>
                          </div>
                          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                            {offer.plan.loans.length === 0 ? (
                              <div className="text-xs text-teal-600 dark:text-teal-300">Zero loans required!</div>
                            ) : (
                              offer.plan.loans.map((l) => (
                                <div key={l.key} className="flex justify-between text-xs">
                                  <span className="text-slate-500 dark:text-slate-400 truncate pr-2">{l.name}</span>
                                  <span className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">
                                    {formatCurrency(l.borrowed)}
                                  </span>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                        <div className="text-[10px] text-slate-500 text-center font-mono">
                          ← Click to flip back
                        </div>
                      </div>
                    }
                  />
                  {/* Placed outside FlipCard to avoid nested <button> pointer-capture bugs */}
                  <div className="flex justify-end px-1">
                    <button
                      type="button"
                      onClick={() => onRemoveOffer(offer.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-stone-600 dark:text-slate-400 hover:border-rose-400 hover:text-rose-500 transition-colors cursor-pointer"
                      aria-label={`Remove ${offer.label}`}
                    >
                      <Trash2 className="w-3 h-3" />
                      Remove Offer
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <SpotlightCard theme={theme} className={`${cardCls} p-5 sm:p-6`}>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-1">
              Side-by-Side 4-Year Financial Comparison
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              Compare institutional grants, ScholarKnap expected scholarships, net borrowed principal, and total repaid.
            </p>
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
                  <CartesianGrid stroke={isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)'} strokeDasharray="3 3" />
                  <XAxis dataKey="name" stroke={isDark ? '#94a3b8' : '#475569'} fontSize={12} />
                  <YAxis tickFormatter={(v) => `$${Math.round(v / 1000)}k`} stroke={isDark ? '#94a3b8' : '#475569'} fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      background: isDark ? '#0b1220' : '#ffffff',
                      border: isDark ? '1px solid rgba(45,212,191,0.35)' : '1px solid rgba(13,148,136,0.3)',
                      borderRadius: 12,
                      color: isDark ? '#f1f5f9' : '#0f172a',
                    }}
                    formatter={(v) => formatCurrency(Number(v ?? 0))}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="grants" name="Total Grants" fill={isDark ? '#2dd4bf' : '#0d9488'} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="knapsack" name="Knapsack Stack" fill={isDark ? '#38bdf8' : '#0284c7'} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="borrowed" name="Net Borrowed" fill={isDark ? '#fbbf24' : '#d97706'} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="repaid" name="Total Repaid" fill={isDark ? '#fb7185' : '#e11d48'} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SpotlightCard>
        </>
      )}
    </div>
  );
}
