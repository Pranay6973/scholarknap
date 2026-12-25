import { describe, expect, it } from 'vitest';
import {
  computeMarginalHourValue,
  computeParetoFrontier,
  computeTransferSavings,
  solveScholarshipKnapsack,
} from '@/lib/knapsack';
import type { ScholarshipItem } from '@/types/gradbuddy';

const TEST_ITEMS: ScholarshipItem[] = [
  {
    id: 'high-roi',
    name: 'High ROI Grant',
    provider: 'State',
    category: 'Grant',
    annualAmount: 3000,
    isRecurring: true,
    effortHours: 2,
    winProbability: 0.8,
    deadlineWindow: 'Jan',
    tags: ['college', 'need-based'],
    sourceUrl: 'https://studentaid.gov/',
    tip: 'Apply early',
  },
  {
    id: 'mid-roi',
    name: 'Community Award',
    provider: 'Rotary',
    category: 'Community',
    annualAmount: 2000,
    isRecurring: false,
    effortHours: 3,
    winProbability: 0.5,
    deadlineWindow: 'Feb',
    tags: ['college', 'community'],
    sourceUrl: 'https://www.rotary.org/',
    tip: 'Local focus',
  },
  {
    id: 'low-roi-lottery',
    name: 'National Lottery',
    provider: 'Big Foundation',
    category: 'National Merit',
    annualAmount: 10000,
    isRecurring: true,
    effortHours: 16,
    winProbability: 0.05,
    deadlineWindow: 'Dec',
    tags: ['college', 'merit'],
    sourceUrl: 'https://bigfuture.collegeboard.org/',
    tip: 'Long shot',
  },
];

describe('solveScholarshipKnapsack', () => {
  it('picks the provably optimal items within time budget', () => {
    const res = solveScholarshipKnapsack({
      items: TEST_ITEMS,
      hoursBudget: 5,
      degreeYears: 4,
      activeTags: ['college'],
    });
    const ids = res.selectedItems.map((x) => x.item.id);
    expect(ids).toContain('high-roi');
    expect(ids).toContain('mid-roi');
    expect(ids).not.toContain('low-roi-lottery');
    expect(res.totalHoursUsed).toBeLessThanOrEqual(5);
    expect(res.totalExpectedSavings).toBe(3000 * 4 * 0.8 + 2000 * 0.5);
  });

  it('returns empty selection when hours budget is zero', () => {
    const res = solveScholarshipKnapsack({
      items: TEST_ITEMS,
      hoursBudget: 0,
      degreeYears: 4,
      activeTags: ['college'],
    });
    expect(res.selectedItems).toHaveLength(0);
    expect(res.totalExpectedSavings).toBe(0);
    expect(res.hoursRemaining).toBe(0);
  });

  it('respects locked and excluded scholarship ids', () => {
    const res = solveScholarshipKnapsack({
      items: TEST_ITEMS,
      hoursBudget: 20,
      degreeYears: 4,
      activeTags: ['college'],
      lockedIds: ['low-roi-lottery'],
      excludedIds: ['high-roi'],
    });
    const ids = res.selectedItems.map((x) => x.item.id);
    expect(ids).toContain('low-roi-lottery');
    expect(ids).not.toContain('high-roi');
  });

  it('penalizes low-probability awards more in conservative mode', () => {
    const balanced = solveScholarshipKnapsack({
      items: TEST_ITEMS,
      hoursBudget: 25,
      degreeYears: 4,
      activeTags: ['college'],
      riskMode: 'balanced',
    });
    const conservative = solveScholarshipKnapsack({
      items: TEST_ITEMS,
      hoursBudget: 25,
      degreeYears: 4,
      activeTags: ['college'],
      riskMode: 'conservative',
    });
    expect(conservative.conservativeSavings).toBeGreaterThanOrEqual(0);
    expect(balanced.totalExpectedSavings).toBeGreaterThanOrEqual(conservative.totalExpectedSavings);
  });

  it('computes monotonically non-decreasing Pareto frontier', () => {
    const frontier = computeParetoFrontier(
      { items: TEST_ITEMS, degreeYears: 4, activeTags: ['college'] },
      45000,
      80000,
      40
    );
    expect(frontier.length).toBeGreaterThan(3);
    for (let i = 1; i < frontier.length; i++) {
      expect(frontier[i].expectedSavings).toBeGreaterThanOrEqual(frontier[i - 1].expectedSavings);
      expect(frontier[i].estimatedBorrowed).toBeLessThanOrEqual(frontier[i - 1].estimatedBorrowed);
    }
  });

  it('identifies marginal value of extra hours', () => {
    const m = computeMarginalHourValue(
      { items: TEST_ITEMS, hoursBudget: 2, degreeYears: 4, activeTags: ['college'] },
      3
    );
    expect(m.additionalSavings).toBe(1000);
    expect(m.nextBestItem?.id).toBe('mid-roi');
  });

  it('calculates positive 2+2 community college transfer savings', () => {
    const t = computeTransferSavings(25000, 14000, 6000);
    expect(t.netSavings).toBeGreaterThan(0);
    expect(t.transferNetTotal).toBeLessThan(t.fourYearNetTotal);
    expect(t.pctSaved).toBeGreaterThan(10);
  });
});
