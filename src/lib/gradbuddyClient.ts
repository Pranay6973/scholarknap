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

async function fetchJsonWithTimeout(url: string, init?: RequestInit): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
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
      throw new Error(detail);
    }
    const ct = res.headers.get('content-type') ?? '';
    if (!ct.toLowerCase().includes('application/json')) {
      throw new Error('Unexpected non-JSON response from GradBuddy API');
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

const PlanTopLevelSchema = z.object({
  version: z.string().optional(),
  engine: z.string().optional(),
  person: z.record(z.string(), z.unknown()).optional(),
  context: z.record(z.string(), z.unknown()).optional(),
  defaults: z.record(z.string(), z.unknown()).optional(),
  headline: z.record(z.string(), z.unknown()).optional(),
  explanation: z.record(z.string(), z.unknown()).optional(),
  payment_limit: z.record(z.string(), z.unknown()).optional(),
  link: z.record(z.string(), z.unknown()).optional(),
  model: z.record(z.string(), z.unknown()).optional(),
  minimum: z.record(z.string(), z.unknown()).optional(),
  lowest_fixed_payment: z.record(z.string(), z.unknown()).optional(),
});

function parsePlanResponse(rawUnknown: unknown, profile: StudentProfile): GradBuddyPlanResult {
  const raw = PlanTopLevelSchema.parse(rawUnknown);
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
    : 0;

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
    totalBorrowed: Math.round(asNumber(headline.total_borrowed, asNumber(breakdown.borrowed))),
    totalRepaid: Math.round(asNumber(breakdown.repaid, 0)),
    interestBeforeGrad: Math.round(asNumber(breakdown.interest_before_grad, 0)),
    interestAfterGrad: Math.round(asNumber(breakdown.interest_after_grad, 0)),
    recommendedMonthlyPayment: Math.round(asNumber(headline.monthly_payment, 0)),
    minimumMonthlyPayment: Math.round(minTotalMonthly),
    minimumTotalRepaid: Math.round(asNumber(minimum.total_cost, 0)),
    lowestFixedMonthlyPayment: Math.round(fixedTotalMonthly),
    lowestFixedTotalRepaid: Math.round(asNumber(lowestFixed.total_cost, 0)),
    repaymentMonths: Math.round(asNumber(headline.repayment_months, 0)),
    incomeSharePct: Math.round(asNumber(headline.income_share_pct, 0)),
    headlineTitle: asString(explanation.title, 'Plan generated'),
    headlineLead: asString(explanation.lead, ''),
    details,
    noNewLoans: Boolean(headline.no_new_loans),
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
