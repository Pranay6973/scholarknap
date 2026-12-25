import { describe, expect, it } from 'vitest';
import { runMonteCarloSimulation } from '@/lib/monteCarlo';

describe('runMonteCarloSimulation', () => {
  it('is deterministic with identical seed', () => {
    const a = runMonteCarloSimulation({
      principal: 32000,
      baselinePrincipal: 48000,
      startingIncome: 78000,
      seed: 42,
      trials: 300,
    });
    const b = runMonteCarloSimulation({
      principal: 32000,
      baselinePrincipal: 48000,
      startingIncome: 78000,
      seed: 42,
      trials: 300,
    });
    expect(a.p50Months).toBe(b.p50Months);
    expect(a.p50TotalRepaid).toBe(b.p50TotalRepaid);
    expect(a.medianInterestSaved).toBe(b.medianInterestSaved);
  });

  it('preserves percentile ordering P10 <= P50 <= P90', () => {
    const res = runMonteCarloSimulation({
      principal: 42000,
      baselinePrincipal: 58000,
      startingIncome: 72000,
      trials: 400,
    });
    expect(res.p10Months).toBeLessThanOrEqual(res.p50Months);
    expect(res.p50Months).toBeLessThanOrEqual(res.p90Months);
    expect(res.p10TotalRepaid).toBeLessThanOrEqual(res.p50TotalRepaid);
    expect(res.p50TotalRepaid).toBeLessThanOrEqual(res.p90TotalRepaid);
    expect(res.medianInterestSaved).toBeGreaterThan(0);
    expect(res.probUnder20PctDti).toBeGreaterThanOrEqual(res.probUnder10PctDti);
  });

  it('handles zero borrowed principal gracefully', () => {
    const res = runMonteCarloSimulation({
      principal: 0,
      baselinePrincipal: 20000,
      startingIncome: 65000,
      trials: 200,
    });
    expect(res.p50Months).toBe(0);
    expect(res.p50TotalRepaid).toBe(0);
    expect(res.probUnder10PctDti).toBe(100);
  });
});
