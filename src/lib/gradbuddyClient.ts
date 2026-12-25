import { isSafeHttpsUrl, sanitizeSingleLine } from '@/lib/format';
import {
  CollegeItemSchema,
  GradBuddyHealthSchema,
  MajorItemSchema,
  type CollegeItem,
  type CollegeYearBreakdown,
  type DegreeType,
  type GradBuddyHealth,
  type GradBuddyModelPoint,
  type GradBuddyPlanResult,
  type HousingOption,
  type LoanSummaryItem,
  type MajorItem,
  type StudentProfile,
} from '@/types/gradbuddy';
import { z } from 'zod';

const GRADBUDDY_BASE = 'https://plan.gradbuddy.io';
const ALLOWED_LINK_HOSTS = ['uat.gradbuddy.io', 'gradbuddy.io', 'www.gradbuddy.io'];
const REQUEST_TIMEOUT_MS = 20000;

let collegesCache: CollegeItem[] | null = null;
const majorsCache = new Map<string, MajorItem[]>();

export class GradBuddyApiError extends Error {
  readonly isNetworkError: boolean;
  readonly status?: number;
  constructor(message: string, options?: { isNetworkError?: boolean; status?: number }) {
    super(message);
    this.name = 'GradBuddyApiError';
    this.isNetworkError = options?.isNetworkError ?? false;
    this.status = options?.status;
  }
}

async function fetchJsonWithTimeout(url: string, init?: RequestInit): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    let res: Response;
    try {
      res = await fetch(url, {
        ...init,
        signal: controller.signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
    } catch {
      throw new GradBuddyApiError('Unable to reach plan.gradbuddy.io. Check your internet connection and retry.', {
        isNetworkError: true,
      });
    }
    if (!res.ok) {
      let detail = `GradBuddy API returned HTTP ${res.status}`;
      try {
        const errBody = (await res.json()) as { error?: string };
        if (typeof errBody?.error === 'string') {
          detail = sanitizeSingleLine(errBody.error, 200);
        }
      } catch {
        // Ignore parse failures
      }
      throw new GradBuddyApiError(detail, { isNetworkError: res.status >= 500, status: res.status });
    }
    const ct = res.headers.get('content-type') ?? '';
    if (!ct.toLowerCase().includes('application/json')) {
      throw new GradBuddyApiError('Unexpected non-JSON response from GradBuddy API', {
        isNetworkError: true,
      });
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function checkGradBuddyHealth(): Promise<{ ok: boolean; health: GradBuddyHealth | null }> {
  try {
    const raw = await fetchJsonWithTimeout(`${GRADBUDDY_BASE}/health`);
    const parsed = GradBuddyHealthSchema.safeParse(raw);
    if (!parsed.success) return { ok: false, health: null };
    return { ok: parsed.data.ok, health: parsed.data };
  } catch {
    return { ok: false, health: null };
  }
}

/**
 * Loads the live U.S. college directory directly from GradBuddy Plan API.
 * Never returns mock/hardcoded schools — throws an honest error if unavailable.
 */
export async function loadAllColleges(): Promise<CollegeItem[]> {
  if (collegesCache && collegesCache.length > 0) {
    return collegesCache;
  }
  const raw = await fetchJsonWithTimeout(`${GRADBUDDY_BASE}/v1/colleges`);
  const arr = z.array(CollegeItemSchema).parse(raw);
  const filtered = arr.filter((c) => c.degrees.length > 0);
  collegesCache = filtered.length > 0 ? filtered : arr;
  return collegesCache;
}

export function searchColleges(colleges: CollegeItem[], query: string, limit = 15): CollegeItem[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return colleges.slice(0, limit);
  }
  const scored: Array<{ c: CollegeItem; score: number }> = [];
  for (const c of colleges) {
    const name = c.name.toLowerCase();
    const short = c.short_name.toLowerCase();
    const alias = c.alias.toLowerCase();
    const state = c.state.toLowerCase();
    let score = 0;
    if (short === q || alias === q) score = 100;
    else if (name.startsWith(q) || short.startsWith(q)) score = 80;
    else if (name.includes(q) || short.includes(q) || alias.includes(q)) score = 60;
    else if (c.city.toLowerCase().includes(q) || state === q) score = 35;
    if (score > 0) {
      if (c.degrees.includes('bachelors')) score += 8;
      scored.push({ c, score });
    }
  }
  scored.sort((a, b) => b.score - a.score || a.c.name.localeCompare(b.c.name));
  return scored.slice(0, limit).map((s) => s.c);
}

/**
 * Loads live majors & salary projections for a specific IPEDS college unit_id.
 * Never returns mock majors.
 */
export async function loadMajorsForCollege(
  unitId: string,
  degreeType: DegreeType = 'bachelors'
): Promise<MajorItem[]> {
  if (!/^\d{1,12}$/.test(unitId)) {
    throw new Error('Select a valid U.S. college first.');
  }
  const cacheKey = `${unitId}:${degreeType}`;
  const cached = majorsCache.get(cacheKey);
  if (cached) return cached;

  const raw = (await fetchJsonWithTimeout(
    `${GRADBUDDY_BASE}/v1/colleges/${encodeURIComponent(unitId)}/majors?degree_type=${encodeURIComponent(degreeType)}`
  )) as { majors?: unknown };
  const parsed = z.array(MajorItemSchema).parse(raw?.majors ?? []);
  const sorted = [...parsed].sort((a, b) => {
    if (a.at_school !== b.at_school) return a.at_school ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  majorsCache.set(cacheKey, sorted);
  return sorted;
}

function asNumber(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

const NullableRecord = z.record(z.string(), z.unknown()).nullable().optional();

const PlanTopLevelSchema = z.object({
  version: z.string().nullable().optional(),
  engine: z.string().nullable().optional(),
  person: NullableRecord,
  context: NullableRecord,
  defaults: NullableRecord,
  headline: NullableRecord,
  explanation: NullableRecord,
  payment_limit: NullableRecord,
  link: NullableRecord,
  model: NullableRecord,
  minimum: NullableRecord,
  lowest_fixed_payment: NullableRecord,
});

function parsePlanResponse(rawUnknown: unknown, profile: StudentProfile): GradBuddyPlanResult {
  const parsed = PlanTopLevelSchema.safeParse(rawUnknown);
  if (!parsed.success) {
    throw new GradBuddyApiError(
      'GradBuddy returned an unexpected plan format for this school/degree combination. Try switching degree type or choosing another college.',
      { isNetworkError: false }
    );
  }
  const raw = parsed.data;
  const person = (raw.person as Record<string, unknown>) ?? {};
  const context = (raw.context as Record<string, unknown>) ?? {};
  const defaults = (raw.defaults as Record<string, unknown>) ?? {};
  const aid = (defaults.aid as Record<string, unknown>) ?? {};
  const salary = (defaults.salary as Record<string, unknown>) ?? {};
  const headline = (raw.headline as Record<string, unknown>) ?? {};
  const breakdown = (headline.breakdown as Record<string, unknown>) ?? {};
  const explanation = (raw.explanation as Record<string, unknown>) ?? {};
  const paymentLimit = (raw.payment_limit as Record<string, unknown>) ?? {};
  const linkObj = (raw.link as Record<string, unknown>) ?? {};
  const model = (raw.model as Record<string, unknown>) ?? {};
  const minimum = (raw.minimum as Record<string, unknown>) ?? {};
  const lowestFixed = (raw.lowest_fixed_payment as Record<string, unknown>) ?? {};

  const rawYears = Array.isArray(breakdown.college_years) ? breakdown.college_years : [];
  const collegeYears: CollegeYearBreakdown[] = rawYears.map((y) => {
    const o = (y as Record<string, unknown>) ?? {};
    return {
      cost: asNumber(o.cost),
      tuition: asNumber(o.tuition),
      housing: asNumber(o.housing),
      other: asNumber(o.other),
      grants: asNumber(o.grants),
      price: asNumber(o.price),
      family: asNumber(o.family),
      work: asNumber(o.work),
      parents: asNumber(o.parents),
      borrowed: asNumber(o.borrowed),
    };
  });

  const rawLoans = Array.isArray(breakdown.loans) ? breakdown.loans : [];
  const loans: LoanSummaryItem[] = rawLoans.map((l) => {
    const o = (l as Record<string, unknown>) ?? {};
    return {
      key: asString(o.key),
      name: asString(o.name, 'Student Loan'),
      borrowed: asNumber(o.borrowed),
    };
  });

  const rawSchedule = Array.isArray(model.schedule) ? model.schedule : [];
  const monthlySeries: GradBuddyModelPoint[] = rawSchedule.map((p) => {
    const o = (p as Record<string, unknown>) ?? {};
    return {
      month: asNumber(o.month),
      payment: asNumber(o.payment),
      principal: asNumber(o.principal),
      interest: asNumber(o.interest),
      balance: asNumber(o.balance),
      federal_payment: asNumber(o.federal_payment),
    };
  });

  const rawScholarships = Array.isArray(person.scholarships) ? person.scholarships : [];
  const baselineScholarships = rawScholarships
    .map((s) => {
      const o = (s as Record<string, unknown>) ?? {};
      return {
        name: asString(o.name, 'Estimated Grant'),
        amount: asNumber(o.amount),
        is_recurring: Boolean(o.is_recurring),
      };
    })
    .filter((s) => s.amount > 0);

  const minTotalMonthly = Array.isArray(minimum.total_monthly_payments)
    ? asNumber(minimum.total_monthly_payments[0])
    : 0;
  const fixedTotalMonthly = Array.isArray(lowestFixed.total_monthly_payments)
    ? asNumber(lowestFixed.total_monthly_payments[0])
    : asNumber(lowestFixed.monthly_payment, 0);

  const explanationGap = (explanation.gap as Record<string, unknown>) ?? {};
  const gapNeedMonthly = asNumber(explanationGap.need, 0);
  const explanationLead = asString(explanation.lead, '');
  const explanationKind = asString(explanation.kind, '');

  const leadBorrowedMatch = explanationLead.match(/borrow \$([\d,]+)/i);
  const parsedLeadBorrowed = leadBorrowedMatch ? Number(leadBorrowedMatch[1].replace(/,/g, '')) : 0;
  const sumYearBorrowed = collegeYears.reduce((sum, y) => sum + y.borrowed, 0);
  const sumLoanBorrowed = loans.reduce((sum, l) => sum + l.borrowed, 0);

  const resolvedBorrowed = Math.round(
    asNumber(headline.total_borrowed, 0) ||
      asNumber(breakdown.borrowed, 0) ||
      sumLoanBorrowed ||
      sumYearBorrowed ||
      parsedLeadBorrowed
  );
  const resolvedMinMonthly = Math.round(minTotalMonthly || fixedTotalMonthly || gapNeedMonthly);
  const resolvedFixedMonthly = Math.round(fixedTotalMonthly || gapNeedMonthly || minTotalMonthly);
  const resolvedRepaymentMonths = Math.round(
    asNumber(headline.repayment_months, 0) ||
      (explanationKind === 'no-plan' && resolvedBorrowed > 0 ? 120 : 0)
  );
  const resolvedNoNewLoans =
    typeof headline.no_new_loans === 'boolean' ? headline.no_new_loans : resolvedBorrowed === 0;

  const rawUrl = asString(linkObj.url, '');
  const signedUrl = isSafeHttpsUrl(rawUrl, ALLOWED_LINK_HOSTS) ? rawUrl : null;

  const basis = (salary.basis as Record<string, unknown>) ?? {};
  const details = Array.isArray(explanation.details)
    ? explanation.details.filter((d): d is string => typeof d === 'string')
    : [];

  return {
    source: 'live',
    version: asString(raw.version, 'live'),
    engine: asString(raw.engine, 'highs-wasm'),
    fetchedAt: new Date().toISOString(),
    collegeId: asString(context.college_id, profile.collegeId),
    collegeName: asString(context.college_name, profile.collegeName),
    state: asString(context.state, profile.homeState),
    majorName: asString(salary.major, profile.majorName),
    cipCode: asString(context.cip_code, profile.majorCip),
    housing: (asString(context.housing, profile.housing) as HousingOption) || profile.housing,
    degreeType: (asString(context.degree_type, profile.degreeType) as DegreeType) || profile.degreeType,
    startingIncome: asNumber(person.starting_income, 0),
    incomeSource: asString(basis.source, 'modeled'),
    tuition: asNumber(person.tuition, 0),
    roomAndBoard: asNumber(person.room_and_board, 0),
    otherExpenses: asNumber(person.other_expenses, 0),
    annualGrants: asNumber(aid.grants, baselineScholarships.reduce((s, x) => s + x.amount, 0)),
    freeTuitionFlag: typeof context.free_tuition === 'string' ? context.free_tuition : null,
    totalBorrowed: resolvedBorrowed,
    totalRepaid: Math.round(asNumber(breakdown.repaid, 0)),
    interestBeforeGrad: Math.round(asNumber(breakdown.interest_before_grad, 0)),
    interestAfterGrad: Math.round(asNumber(breakdown.interest_after_grad, 0)),
    recommendedMonthlyPayment: Math.round(asNumber(headline.monthly_payment, 0) || resolvedFixedMonthly),
    minimumMonthlyPayment: resolvedMinMonthly,
    minimumTotalRepaid: Math.round(asNumber(minimum.total_cost, 0)),
    lowestFixedMonthlyPayment: resolvedFixedMonthly,
    lowestFixedTotalRepaid: Math.round(asNumber(lowestFixed.total_cost, 0)),
    repaymentMonths: resolvedRepaymentMonths,
    incomeSharePct: Math.round(
      asNumber(headline.income_share_pct, 0) ||
        (asNumber(person.starting_income, 0) > 0 && resolvedFixedMonthly > 0
          ? (resolvedFixedMonthly / (asNumber(person.starting_income, 0) / 12)) * 100
          : 0)
    ),
    headlineTitle: asString(explanation.title, 'Plan generated'),
    headlineLead: explanationLead,
    details,
    noNewLoans: resolvedNoNewLoans,
    collegeYears,
    loans,
    monthlySeries,
    livingMetro: typeof paymentLimit.living_metro === 'string' ? paymentLimit.living_metro : null,
    practicalShare: typeof paymentLimit.practical_share === 'number' ? paymentLimit.practical_share : null,
    signedUrl,
    tuitionCoveredNote: typeof model.tuition_covered === 'string' ? model.tuition_covered : null,
    baselineScholarships,
  };
}

/**
 * Fetches a live GradBuddy plan using the two-step grant preservation pattern.
 * Throws a clear error if the live API cannot be reached — never fabricates mock numbers.
 */
export async function fetchGradBuddyPlan(
  profile: StudentProfile,
  extraAnnualScholarships = 0
): Promise<GradBuddyPlanResult> {
  if (!profile.collegeId || !/^\d{1,12}$/.test(profile.collegeId)) {
    throw new Error('Select a U.S. college from the live directory first.');
  }

  const basePerson: Record<string, unknown> = {
    college: Number(profile.collegeId),
    major: profile.majorCip || profile.majorName,
    degree_type: profile.degreeType,
    state: profile.homeState.toUpperCase().slice(0, 2),
    family_income: Math.max(0, Math.min(2000000, Math.round(profile.familyIncome))),
    housing: profile.housing,
    graduation_time: Math.max(1, Math.min(6, Math.round(profile.graduationYears))),
    parent_contribution: Math.max(0, Math.round(profile.parentContribution)),
    student_employment_contribution: Math.max(0, Math.round(profile.workContribution)),
  };

  const baselineRaw = (await fetchJsonWithTimeout(`${GRADBUDDY_BASE}/v1/plan`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ fill_defaults: true, person: basePerson }),
  })) as Record<string, unknown>;

  const baselinePlan = parsePlanResponse(baselineRaw, profile);

  if (extraAnnualScholarships <= 0) {
    return baselinePlan;
  }

  // Two-step grant preservation: keep GradBuddy's baseline estimated grant + append user's knapsack stack
  const combinedScholarships = [
    ...baselinePlan.baselineScholarships.map((s) => ({
      name: s.name,
      amount: s.amount,
      is_recurring: s.is_recurring,
    })),
    {
      name: 'User Scholarship Stack (Expected)',
      amount: Math.round(extraAnnualScholarships),
      is_recurring: true,
    },
  ];

  const stackedRaw = (await fetchJsonWithTimeout(`${GRADBUDDY_BASE}/v1/plan`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      fill_defaults: true,
      person: {
        ...basePerson,
        scholarships: combinedScholarships,
      },
    }),
  })) as Record<string, unknown>;

  const stackedPlan = parsePlanResponse(stackedRaw, profile);
  return {
    ...stackedPlan,
    baselineScholarships: baselinePlan.baselineScholarships,
  };
}
