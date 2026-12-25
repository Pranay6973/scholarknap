import type { MonteCarloBandPoint, MonteCarloResult } from '@/types/gradbuddy';

export interface MonteCarloInput {
  principal: number; // Post-knapsack borrowed principal
  baselinePrincipal: number; // Before-knapsack borrowed principal
  startingIncome: number;
  baseApr?: number; // e.g., 0.068
  extraMonthlyPayment?: number;
  incomeShareTarget?: number; // e.g., 0.14
  trials?: number;
  seed?: number;
  startYear?: number;
}

/** Deterministic Mulberry32 PRNG so tests & demos are reproducible. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number): number {
  const u1 = Math.max(1e-7, rand());
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const next = sorted[base + 1];
  return next !== undefined ? sorted[base] + rest * (next - sorted[base]) : sorted[base];
}

function simulateSinglePath(
  principal: number,
  monthlyIncomeBase: number,
  annualApr: number,
  annualGrowth: number,
  incomeShare: number,
  extraMonthly: number,
  maxMonths = 180
): { months: number; totalRepaid: number; balances: number[]; peakDti: number } {
  let balance = Math.max(0, principal);
  let totalRepaid = 0;
  let months = 0;
  let peakDti = 0;
  const monthlyRate = Math.max(0, annualApr) / 12;
  const balances: number[] = new Array(maxMonths + 1).fill(0);
  balances[0] = balance;

  // Standard 10-year minimum floor
  const minFloor =
    balance <= 0
      ? 0
      : monthlyRate > 0
        ? (balance * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -120))
        : balance / 120;

  while (balance > 0.01 && months < maxMonths) {
    months++;
    const yearIdx = Math.floor((months - 1) / 12);
    const curMonthlyIncome = monthlyIncomeBase * Math.pow(1 + annualGrowth, yearIdx);
    const interest = balance * monthlyRate;
    balance += interest;

    const planned = Math.max(minFloor, curMonthlyIncome * incomeShare + extraMonthly);
    const payment = Math.min(balance, planned);
    balance -= payment;
    totalRepaid += payment;
    if (curMonthlyIncome > 0) {
      const dti = payment / curMonthlyIncome;
      if (dti > peakDti) peakDti = dti;
    }
    balances[months] = Math.max(0, balance);
  }

  return { months, totalRepaid, balances, peakDti };
}

/**
 * Runs a seeded Monte Carlo simulation comparing the student's baseline debt path
 * against their ScholarKnap-optimized path under salary & rate uncertainty.
 */
export function runMonteCarloSimulation(input: MonteCarloInput): MonteCarloResult {
  const {
    principal,
    baselinePrincipal,
    startingIncome,
    baseApr = 0.068,
    extraMonthlyPayment = 0,
    incomeShareTarget = 0.14,
    trials = 600,
    seed = 20261219,
    startYear = 2030,
  } = input;

  const safeTrials = Math.max(100, Math.min(2000, trials));
  const maxMonths = 144; // 12-year display horizon
  const rand = mulberry32(seed);

  const monthsArr: number[] = [];
  const repaidArr: number[] = [];
  const baselineRepaidArr: number[] = [];
  const monthBuckets: number[][] = Array.from({ length: maxMonths + 1 }, () => []);
  const baselineBuckets: number[][] = Array.from({ length: maxMonths + 1 }, () => []);

  let under10 = 0;
  let under20 = 0;

  for (let i = 0; i < safeTrials; i++) {
    // Salary shock: std ~14%, floored at 55% of baseline
    const incomeMult = Math.max(0.55, Math.min(1.55, 1 + gaussian(rand) * 0.14));
    // Wage growth uncertainty: mean 3.2%, std 1.1%
    const wageGrowth = Math.max(0.0, Math.min(0.08, 0.032 + gaussian(rand) * 0.011));
    // Interest rate drift: std 0.85%
    const apr = Math.max(0.03, Math.min(0.115, baseApr + gaussian(rand) * 0.0085));
    const monthlyIncome = (startingIncome * incomeMult) / 12;

    const opt = simulateSinglePath(
      principal,
      monthlyIncome,
      apr,
      wageGrowth,
      incomeShareTarget,
      extraMonthlyPayment,
      maxMonths
    );
    const base = simulateSinglePath(
      baselinePrincipal,
      monthlyIncome,
      apr,
      wageGrowth,
      incomeShareTarget,
      0,
      maxMonths
    );

    monthsArr.push(opt.months);
    repaidArr.push(opt.totalRepaid);
    baselineRepaidArr.push(base.totalRepaid);
    if (opt.peakDti <= 0.1) under10++;
    if (opt.peakDti <= 0.2) under20++;

    // Sample every 6 months for snappy chart rendering
    for (let m = 0; m <= maxMonths; m += 6) {
      monthBuckets[m].push(opt.balances[m] ?? 0);
      baselineBuckets[m].push(base.balances[m] ?? 0);
    }
  }

  monthsArr.sort((a, b) => a - b);
  repaidArr.sort((a, b) => a - b);
  baselineRepaidArr.sort((a, b) => a - b);

  const series: MonteCarloBandPoint[] = [];
  for (let m = 0; m <= maxMonths; m += 6) {
    const b = monthBuckets[m].sort((a, c) => a - c);
    const baseB = baselineBuckets[m].sort((a, c) => a - c);
    const yearOffset = m / 12;
    series.push({
      month: m,
      yearLabel: `${startYear + Math.floor(yearOffset)}${m % 12 === 6 ? '.5' : ''}`,
      p10: Math.round(quantile(b, 0.1)),
      p50: Math.round(quantile(b, 0.5)),
      p90: Math.round(quantile(b, 0.9)),
      baselineP50: Math.round(quantile(baseB, 0.5)),
    });
  }

  const p50Total = Math.round(quantile(repaidArr, 0.5));
  const baselineP50Total = Math.round(quantile(baselineRepaidArr, 0.5));

  return {
    trials: safeTrials,
    p10Months: Math.round(quantile(monthsArr, 0.1)),
    p50Months: Math.round(quantile(monthsArr, 0.5)),
    p90Months: Math.round(quantile(monthsArr, 0.9)),
    p10TotalRepaid: Math.round(quantile(repaidArr, 0.1)),
    p50TotalRepaid: p50Total,
    p90TotalRepaid: Math.round(quantile(repaidArr, 0.9)),
    baselineP50TotalRepaid: baselineP50Total,
    medianInterestSaved: Math.max(0, baselineP50Total - p50Total),
    probUnder10PctDti: Math.round((under10 / safeTrials) * 100),
    probUnder20PctDti: Math.round((under20 / safeTrials) * 100),
    series,
  };
}
