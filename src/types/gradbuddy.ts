import { z } from 'zod';

export const DegreeTypeSchema = z.enum(['bachelors', 'associates', 'masters']);
export type DegreeType = z.infer<typeof DegreeTypeSchema>;

export const HousingSchema = z.enum([
  'on_campus',
  'off_campus_not_with_family',
  'off_campus_with_family',
]);
export type HousingOption = z.infer<typeof HousingSchema>;

export const CollegeItemSchema = z.object({
  unit_id: z.string(),
  name: z.string(),
  short_name: z.string().optional().default(''),
  alias: z.string().optional().default(''),
  city: z.string().optional().default(''),
  state: z.string().optional().default(''),
  sector: z.string().optional().default(''),
  degrees: z.array(z.string()).optional().default([]),
  default_housing: z.string().optional().default('on_campus'),
});
export type CollegeItem = z.infer<typeof CollegeItemSchema>;

export const MajorItemSchema = z.object({
  cip_code: z.string(),
  name: z.string(),
  family: z
    .object({
      name: z.string(),
      cip_code: z.string(),
    })
    .nullable()
    .optional(),
  pay: z
    .object({
      amount: z.number(),
      basis: z
        .object({
          source: z.string(),
          data_year: z.number().optional(),
          projected_to_year: z.number().optional(),
        })
        .optional(),
    })
    .nullable()
    .optional(),
  at_school: z.boolean().optional().default(false),
  offering: z.string().optional().default('unknown'),
});
export type MajorItem = z.infer<typeof MajorItemSchema>;

export const GradBuddyHealthSchema = z.object({
  ok: z.boolean(),
  engine: z.string().optional(),
  data: z.string().optional(),
  lists: z.string().optional(),
  signed: z.boolean().optional(),
  link_origin: z.string().optional(),
  version: z.string().optional(),
});
export type GradBuddyHealth = z.infer<typeof GradBuddyHealthSchema>;

export interface CollegeYearBreakdown {
  cost: number;
  tuition: number;
  housing: number;
  other: number;
  grants: number;
  price: number;
  family: number;
  work: number;
  parents: number;
  borrowed: number;
}

export interface LoanSummaryItem {
  key: string;
  name: string;
  borrowed: number;
}

export interface GradBuddyModelPoint {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
  federal_payment?: number;
}

export interface GradBuddyPlanResult {
  source: 'live' | 'fallback';
  version: string;
  engine: string;
  fetchedAt: string;
  collegeId: string;
  collegeName: string;
  state: string;
  majorName: string;
  cipCode: string;
  housing: HousingOption;
  degreeType: DegreeType;
  startingIncome: number;
  incomeSource: string;
  tuition: number;
  roomAndBoard: number;
  otherExpenses: number;
  annualGrants: number;
  freeTuitionFlag: string | null;
  totalBorrowed: number;
  totalRepaid: number;
  interestBeforeGrad: number;
  interestAfterGrad: number;
  recommendedMonthlyPayment: number;
  minimumMonthlyPayment: number;
  minimumTotalRepaid: number;
  lowestFixedMonthlyPayment: number;
  lowestFixedTotalRepaid: number;
  repaymentMonths: number;
  incomeSharePct: number;
  headlineTitle: string;
  headlineLead: string;
  details: string[];
  noNewLoans: boolean;
  collegeYears: CollegeYearBreakdown[];
  loans: LoanSummaryItem[];
  monthlySeries: GradBuddyModelPoint[];
  livingMetro: string | null;
  practicalShare: number | null;
  signedUrl: string | null;
  tuitionCoveredNote: string | null;
  baselineScholarships: Array<{
    name: string;
    amount: number;
    is_recurring: boolean;
  }>;
}

export type EligibilityTag =
  | 'high-school'
  | 'college'
  | 'first-gen'
  | 'stem'
  | 'community'
  | 'need-based'
  | 'merit'
  | 'transfer';

export interface ScholarshipItem {
  id: string;
  name: string;
  provider: string;
  category: 'Grant' | 'National Merit' | 'Community' | 'STEM' | 'Essay-Light' | 'Work-Study';
  annualAmount: number;
  isRecurring: boolean;
  effortHours: number;
  winProbability: number; // 0..1
  deadlineWindow: string;
  tags: EligibilityTag[];
  sourceUrl: string;
  tip: string;
}

export interface KnapsackItemResult {
  item: ScholarshipItem;
  totalPotentialValue: number; // annualAmount * (isRecurring ? years : 1)
  expectedValue: number; // totalPotentialValue * winProbability
  evPerHour: number;
  selected: boolean;
  locked: boolean;
}

export interface KnapsackResult {
  selectedItems: KnapsackItemResult[];
  unselectedItems: KnapsackItemResult[];
  allItems: KnapsackItemResult[];
  totalHoursUsed: number;
  hoursRemaining: number;
  totalExpectedSavings: number;
  totalPotentialSavings: number;
  conservativeSavings: number; // P25-ish floor (sum of >=0.65 prob + 50% of 0.3..0.65)
  effectiveHourlyValue: number;
  annualEquivalentGrant: number;
  solverCellsEvaluated: number;
}

export interface ParetoPoint {
  hoursBudget: number;
  expectedSavings: number;
  potentialSavings: number;
  itemsSelected: number;
  estimatedBorrowed: number;
  debtFreeYears: number;
}

export interface StudentProfile {
  division: 'high-school' | 'college';
  collegeId: string;
  collegeName: string;
  collegeState: string;
  majorCip: string;
  majorName: string;
  degreeType: DegreeType;
  homeState: string;
  familyIncome: number;
  housing: HousingOption;
  graduationYears: number;
  parentContribution: number;
  workContribution: number;
  hoursBudget: number;
  transferTwoPlusTwo: boolean;
  eligibilityTags: EligibilityTag[];
  extraMonthlyPayment: number;
  riskMode: 'balanced' | 'conservative' | 'upside';
}

export interface OfferScenario {
  id: string;
  label: string;
  profile: StudentProfile;
  plan: GradBuddyPlanResult;
  knapsackSavings: number;
  netBorrowedAfterStack: number;
}

export interface MonteCarloBandPoint {
  month: number;
  yearLabel: string;
  p10: number;
  p50: number;
  p90: number;
  baselineP50: number;
}

export interface MonteCarloResult {
  trials: number;
  p10Months: number;
  p50Months: number;
  p90Months: number;
  p10TotalRepaid: number;
  p50TotalRepaid: number;
  p90TotalRepaid: number;
  baselineP50TotalRepaid: number;
  medianInterestSaved: number;
  probUnder10PctDti: number;
  probUnder20PctDti: number;
  series: MonteCarloBandPoint[];
}

export interface AppealInput {
  studentName: string;
  recipientOffice: string;
  collegeName: string;
  netPriceGap: number;
  competingOfferSchool: string;
  competingOfferNetPrice: number;
  circumstance:
    | 'family-income-change'
    | 'medical-or-caregiving'
    | 'competing-offer'
    | 'first-gen-work-gap';
  additionalNotes: string;
  externalScholarshipsTotal: number;
}

export interface ActivityEntry {
  id: string;
  type: 'onboarding' | 'plan' | 'scholarship' | 'offer' | 'appeal' | 'share' | 'settings';
  title: string;
  detail: string;
  timestamp: string;
}

