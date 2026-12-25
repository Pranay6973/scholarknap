import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchGradBuddyPlan, GradBuddyApiError } from '@/lib/gradbuddyClient';
import type { StudentProfile } from '@/types/gradbuddy';

const sampleProfile: StudentProfile = {
  division: 'college',
  collegeId: '180203',
  collegeName: 'Aaniiih Nakoda College',
  collegeState: 'MT',
  majorCip: '14.03',
  majorName: 'Agricultural Engineering',
  degreeType: 'bachelors',
  homeState: 'TX',
  familyIncome: 50000,
  housing: 'on_campus',
  graduationYears: 4,
  parentContribution: 25000,
  workContribution: 0,
  hoursBudget: 15,
  transferTwoPlusTwo: false,
  eligibilityTags: ['college'],
  extraMonthlyPayment: 0,
  riskMode: 'balanced',
};

describe('gradbuddyClient null safety & error classification', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('accepts nullable lowest_fixed_payment, minimum, and link fields from live API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            version: '1.0',
            engine: 'highs-wasm',
            person: { starting_income: 54000, tuition: 3000, room_and_board: 8000, other_expenses: 2000, scholarships: [] },
            context: { college_id: '180203', college_name: 'Aaniiih Nakoda College', state: 'TX', housing: 'on_campus', degree_type: 'bachelors' },
            defaults: { aid: { grants: 9000 }, salary: { major: 'Agricultural Engineering' } },
            headline: { total_borrowed: 0, monthly_payment: 0, repayment_months: 0, income_share_pct: 0, no_new_loans: true, breakdown: { borrowed: 0, repaid: 0, college_years: [], loans: [] } },
            explanation: { title: 'No loans needed', lead: 'Covered by grants and family cash.', details: [] },
            payment_limit: null,
            link: null,
            model: null,
            minimum: null,
            lowest_fixed_payment: null,
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      )
    );

    const plan = await fetchGradBuddyPlan(sampleProfile, 0);
    expect(plan.collegeId).toBe('180203');
    expect(plan.totalBorrowed).toBe(0);
    expect(plan.lowestFixedMonthlyPayment).toBe(0);
    expect(plan.signedUrl).toBeNull();
  });

  it('marks HTTP 400 errors as non-network so global API badge stays online', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: 'degree_type not offered at school' }), {
          status: 400,
          headers: { 'content-type': 'application/json' },
        })
      )
    );

    try {
      await fetchGradBuddyPlan(sampleProfile, 0);
      expect.fail('Expected GradBuddyApiError');
    } catch (err) {
      expect(err).toBeInstanceOf(GradBuddyApiError);
      expect((err as GradBuddyApiError).isNetworkError).toBe(false);
    }
  });

  it('extracts real borrowed amount & monthly payment on over-budget no-plan responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            version: '2026.11.09',
            engine: 'highs-wasm',
            person: { starting_income: 100124, tuition: 49502, room_and_board: 16345, other_expenses: 6537, scholarships: [] },
            context: { college_id: '228778', college_name: 'The University of Texas at Austin', state: 'CA', housing: 'on_campus', degree_type: 'bachelors' },
            defaults: { aid: { grants: 7395 }, salary: { major: 'Computer Science' } },
            headline: null,
            explanation: {
              kind: 'no-plan',
              title: 'Paying this back would take more than your budget',
              lead: "You'd borrow $173,109 for college, and paying it back takes at least $2,710 a month. That is more than your budget.",
              gap: { kind: 'monthly', budget: 1669, need: 2710, gap: 1041 },
              details: [],
            },
            minimum: { total_cost: 0, total_borrowed: 0 },
            lowest_fixed_payment: { monthly_payment: 2705, share_of_salary: 0.324, result: null },
            model: null,
            link: null,
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      )
    );

    const plan = await fetchGradBuddyPlan({ ...sampleProfile, collegeId: '228778', homeState: 'CA' }, 0);
    expect(plan.totalBorrowed).toBe(173109);
    expect(plan.lowestFixedMonthlyPayment).toBe(2705);
    expect(plan.repaymentMonths).toBe(120);
    expect(plan.noNewLoans).toBe(false);
    expect(plan.incomeSharePct).toBeGreaterThan(25);
  });
});
