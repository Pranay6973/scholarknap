import type {
  EligibilityTag,
  KnapsackItemResult,
  KnapsackResult,
  ParetoPoint,
  ScholarshipItem,
} from '@/types/gradbuddy';

export interface KnapsackOptions {
  items: ScholarshipItem[];
  hoursBudget: number;
  degreeYears: number;
  activeTags: EligibilityTag[];
  lockedIds?: string[];
  excludedIds?: string[];
  riskMode?: 'balanced' | 'conservative' | 'upside';
}

const SCALE = 2; // 0.5-hour granularity for exact integer DP weights

function scoreForMode(
  item: ScholarshipItem,
  degreeYears: number,
  riskMode: 'balanced' | 'conservative' | 'upside'
): { potential: number; expected: number; objective: number } {
  const multiplier = item.isRecurring ? Math.max(1, Math.round(degreeYears)) : 1;
  const potential = item.annualAmount * multiplier;
  const expected = potential * item.winProbability;
  if (riskMode === 'conservative') {
    // Penalize low-probability lotteries strongly (concave risk-averse utility)
    const weight = Math.pow(item.winProbability, 1.45);
    return { potential, expected, objective: potential * weight };
  }
  if (riskMode === 'upside') {
    // Boost high-ceiling awards slightly while still weighting probability
    const weight = Math.pow(item.winProbability, 0.72);
    return { potential, expected, objective: potential * weight };
  }
  return { potential, expected, objective: expected };
}

/**
 * Exact 0/1 Knapsack Dynamic Programming solver over half-hour effort units.
 * Respects user eligibility tags, locked-in awards, excluded items, and risk preference.
 */
export function solveScholarshipKnapsack(options: KnapsackOptions): KnapsackResult {
  const {
    items,
    hoursBudget,
    degreeYears,
    activeTags,
    lockedIds = [],
    excludedIds = [],
    riskMode = 'balanced',
  } = options;

  const lockedSet = new Set(lockedIds);
  const excludedSet = new Set(excludedIds);
  const tagSet = new Set(activeTags);

  const eligible = items
    .filter((item) => {
      if (excludedSet.has(item.id)) return false;
      if (lockedSet.has(item.id)) return true;
      if (tagSet.size === 0) return true;
      return item.tags.some((t) => tagSet.has(t));
    })
    .slice(0, 200); // Hard upper cap guards against oversized DP memory allocation

  const scored: KnapsackItemResult[] = eligible.map((item) => {
    const s = scoreForMode(item, degreeYears, riskMode);
    return {
      item,
      totalPotentialValue: Math.round(s.potential),
      expectedValue: Math.round(s.expected),
      evPerHour: item.effortHours > 0 ? Math.round(s.expected / item.effortHours) : 0,
      selected: false,
      locked: lockedSet.has(item.id),
    };
  });

  // Deduct locked items from capacity first
  const safeBudget = Math.max(0, Math.min(200, hoursBudget));
  const lockedItems = scored.filter((r) => r.locked);
  const lockedHours = lockedItems.reduce((acc, r) => acc + r.item.effortHours, 0);
  const remainingBudgetUnits = Math.max(0, Math.round((safeBudget - lockedHours) * SCALE));

  const freeItems = scored.filter((r) => !r.locked);
  const n = freeItems.length;

  // Classic 2D DP table for exact reconstruction
  const dp: Float64Array[] = Array.from({ length: n + 1 }, () => new Float64Array(remainingBudgetUnits + 1));
  let cellsEvaluated = 0;

  for (let i = 1; i <= n; i++) {
    const entry = freeItems[i - 1];
    const w = Math.max(1, Math.round(entry.item.effortHours * SCALE));
    const val = scoreForMode(entry.item, degreeYears, riskMode).objective;
    const prev = dp[i - 1];
    const curr = dp[i];
    for (let cap = 0; cap <= remainingBudgetUnits; cap++) {
      cellsEvaluated++;
      const skip = prev[cap];
      if (w <= cap) {
        const take = prev[cap - w] + val;
        curr[cap] = take > skip ? take : skip;
      } else {
        curr[cap] = skip;
      }
    }
  }

  // Backtrack exact optimal selection
  const selectedIds = new Set<string>(lockedItems.map((r) => r.item.id));
  let rem = remainingBudgetUnits;
  for (let i = n; i >= 1; i--) {
    const entry = freeItems[i - 1];
    const w = Math.max(1, Math.round(entry.item.effortHours * SCALE));
    if (dp[i][rem] !== dp[i - 1][rem] && w <= rem) {
      selectedIds.add(entry.item.id);
      rem -= w;
    }
  }

  const annotated = scored.map((r) => ({ ...r, selected: selectedIds.has(r.item.id) }));
  const selectedItems = annotated
    .filter((r) => r.selected)
    .sort((a, b) => b.evPerHour - a.evPerHour);
  const unselectedItems = annotated
    .filter((r) => !r.selected)
    .sort((a, b) => b.evPerHour - a.evPerHour);

  const totalHoursUsed = Math.round(selectedItems.reduce((sum, r) => sum + r.item.effortHours, 0) * 10) / 10;
  const totalExpectedSavings = selectedItems.reduce((sum, r) => sum + r.expectedValue, 0);
  const totalPotentialSavings = selectedItems.reduce((sum, r) => sum + r.totalPotentialValue, 0);

  // Conservative floor: full credit for high-certainty (>=65%) awards, 40% for mid (30-64%), 0% for moonshots
  const conservativeSavings = Math.round(
    selectedItems.reduce((sum, r) => {
      if (r.item.winProbability >= 0.65) return sum + r.totalPotentialValue * r.item.winProbability * 0.85;
      if (r.item.winProbability >= 0.3) return sum + r.totalPotentialValue * r.item.winProbability * 0.55;
      return sum;
    }, 0)
  );

  const safeYears = Math.max(1, degreeYears);
  return {
    selectedItems,
    unselectedItems,
    allItems: [...selectedItems, ...unselectedItems],
    totalHoursUsed,
    hoursRemaining: Math.max(0, Math.round((safeBudget - totalHoursUsed) * 10) / 10),
    totalExpectedSavings,
    totalPotentialSavings,
    conservativeSavings,
    effectiveHourlyValue: totalHoursUsed > 0 ? Math.round(totalExpectedSavings / totalHoursUsed) : 0,
    annualEquivalentGrant: Math.round(totalExpectedSavings / safeYears),
    solverCellsEvaluated: cellsEvaluated,
  };
}

/**
 * Generates a Pareto frontier curve showing how increasing scholarship effort hours
 * shifts expected savings, remaining debt, and estimated debt-free horizon.
 */
export function computeParetoFrontier(
  baseOptions: Omit<KnapsackOptions, 'hoursBudget'>,
  baseBorrowed: number,
  startingIncome: number,
  maxHours = 60
): ParetoPoint[] {
  const steps = [0, 4, 8, 12, 16, 20, 28, 36, 48, 60].filter((h) => h <= Math.max(maxHours, 40));
  const points: ParetoPoint[] = [];

  for (const h of steps) {
    const res = solveScholarshipKnapsack({ ...baseOptions, hoursBudget: h });
    const estBorrowed = Math.max(0, Math.round(baseBorrowed - res.totalExpectedSavings));
    // Approximate years to repay at 12% of starting income with 6.5% blended APR
    const annualPayment = Math.max(1200, startingIncome * 0.12);
    const rate = 0.065;
    let debtFreeYears = 0;
    if (estBorrowed > 0) {
      const denom = annualPayment - estBorrowed * rate;
      debtFreeYears =
        denom <= 0
          ? 20
          : Math.min(20, Math.round((Math.log(annualPayment / denom) / Math.log(1 + rate)) * 10) / 10);
    }
    points.push({
      hoursBudget: h,
      expectedSavings: res.totalExpectedSavings,
      potentialSavings: res.totalPotentialSavings,
      itemsSelected: res.selectedItems.length,
      estimatedBorrowed: estBorrowed,
      debtFreeYears,
    });
  }

  return points;
}

/**
 * Estimates marginal savings gained by investing `deltaHours` more time in scholarship applications.
 */
export function computeMarginalHourValue(
  options: KnapsackOptions,
  deltaHours = 5
): { additionalSavings: number; perExtraHour: number; nextBestItem: ScholarshipItem | null } {
  const current = solveScholarshipKnapsack(options);
  const expanded = solveScholarshipKnapsack({
    ...options,
    hoursBudget: options.hoursBudget + deltaHours,
  });
  const currentIds = new Set(current.selectedItems.map((i) => i.item.id));
  const added = expanded.selectedItems.filter((i) => !currentIds.has(i.item.id));
  const additionalSavings = Math.max(0, expanded.totalExpectedSavings - current.totalExpectedSavings);
  return {
    additionalSavings,
    perExtraHour: deltaHours > 0 ? Math.round(additionalSavings / deltaHours) : 0,
    nextBestItem: added.length > 0 ? added[0].item : null,
  };
}

/**
 * Computes estimated savings from a 2+2 Community College transfer path vs 4 years at target school.
 */
export function computeTransferSavings(
  annualTargetTuition: number,
  annualTargetHousing: number,
  annualGrants: number,
  ccAnnualTuition = 3990,
  ccAnnualFees = 1250
): {
  fourYearNetTotal: number;
  transferNetTotal: number;
  netSavings: number;
  pctSaved: number;
} {
  const targetAnnualNet = Math.max(0, annualTargetTuition - annualGrants * 0.65);
  const ccAnnualNet = Math.max(0, ccAnnualTuition + ccAnnualFees - Math.min(annualGrants * 0.45, ccAnnualTuition));
  const housingSaver = Math.round(annualTargetHousing * 0.25); // realistic commuter/shared savings
  const fourYearNetTotal = Math.round(4 * (targetAnnualNet + annualTargetHousing));
  const transferNetTotal = Math.round(
    2 * (ccAnnualNet + Math.max(0, annualTargetHousing - housingSaver)) +
      2 * (targetAnnualNet + annualTargetHousing)
  );
  const netSavings = Math.max(0, fourYearNetTotal - transferNetTotal);
  const pctSaved = fourYearNetTotal > 0 ? Math.round((netSavings / fourYearNetTotal) * 100) : 0;
  return { fourYearNetTotal, transferNetTotal, netSavings, pctSaved };
}
