import { z } from 'zod';
import { isSafeHttpsUrl, isSafeRecordKey } from '@/lib/format';
import {
  DegreeTypeSchema,
  HousingSchema,
  type ActivityEntry,
  type GradBuddyPlanResult,
  type OfferScenario,
  type ScholarshipItem,
  type StudentProfile,
} from '@/types/gradbuddy';

const USERS_KEY = 'scholarknap_accounts_v2';
const SESSION_KEY = 'scholarknap_session_v2';
const WORKSPACE_PREFIX = 'scholarknap_workspace_v2_';

export const PBKDF2_ITERATIONS = 600_000;
const LEGACY_ITERATIONS = 120_000;
const MAX_SCHOLARSHIPS = 200;
const MAX_OFFERS = 4;
const MAX_ACTIVITY = 100;
const MAX_STORAGE_BYTES = 1_500_000;

const EmailSchema = z.string().trim().email('Enter a valid email address').max(120);
const PasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long');
const NameSchema = z
  .string()
  .trim()
  .min(2, 'Enter your name (at least 2 characters)')
  .max(80, 'Name is too long');

const StoredAccountSchema = z.object({
  id: z.string().min(8).max(80),
  fullName: z.string().min(1).max(80),
  email: z.string().email().max(120),
  saltHex: z.string().regex(/^[0-9a-f]{32}$/i),
  hashHex: z.string().regex(/^[0-9a-f]{64}$/i),
  kdfIterations: z.number().int().min(100_000).max(2_000_000).optional(),
  createdAt: z.string().max(40),
  onboardingComplete: z.boolean(),
});

const AuthSessionSchema = z.object({
  userId: z.string().min(8).max(80),
  fullName: z.string().min(1).max(80),
  email: z.string().email().max(120),
  onboardingComplete: z.boolean(),
  signedInAt: z.string().max(40),
});

const EligibilityTagSchema = z.enum([
  'high-school',
  'college',
  'first-gen',
  'stem',
  'community',
  'need-based',
  'merit',
  'transfer',
]);

const ScholarshipItemSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(120),
  provider: z.string().max(100),
  category: z.enum(['Grant', 'National Merit', 'Community', 'STEM', 'Essay-Light', 'Work-Study']),
  annualAmount: z.number().finite().positive().max(200_000),
  isRecurring: z.boolean(),
  effortHours: z.number().finite().min(0.5).max(100),
  winProbability: z.number().finite().min(0.01).max(1),
  deadlineWindow: z.string().max(60),
  tags: z.array(EligibilityTagSchema).max(8),
  sourceUrl: z.string().max(300).refine((u) => u === '' || isSafeHttpsUrl(u), 'Must be https'),
  tip: z.string().max(300),
});

const StudentProfileSchema = z.object({
  division: z.enum(['high-school', 'college']),
  collegeId: z.string().regex(/^\d{1,12}$/),
  collegeName: z.string().min(1).max(160),
  collegeState: z.string().max(2),
  majorCip: z.string().max(12),
  majorName: z.string().max(120),
  degreeType: DegreeTypeSchema,
  homeState: z.string().max(2),
  familyIncome: z.number().finite().min(0).max(2_000_000),
  housing: HousingSchema,
  graduationYears: z.number().int().min(1).max(6),
  parentContribution: z.number().finite().min(0).max(200_000),
  workContribution: z.number().finite().min(0).max(100_000),
  hoursBudget: z.number().finite().min(0).max(80),
  transferTwoPlusTwo: z.boolean(),
  eligibilityTags: z.array(EligibilityTagSchema).max(8),
  extraMonthlyPayment: z.number().finite().min(0).max(10_000),
  riskMode: z.enum(['balanced', 'conservative', 'upside']),
});

const ActivityEntrySchema = z.object({
  id: z.string().min(1).max(80),
  type: z.enum(['onboarding', 'plan', 'scholarship', 'offer', 'appeal', 'share', 'settings']),
  title: z.string().max(120),
  detail: z.string().max(240),
  timestamp: z.string().max(40),
});

export type StoredAccount = z.infer<typeof StoredAccountSchema>;
export type AuthSession = z.infer<typeof AuthSessionSchema>;

export interface UserWorkspace {
  profile: StudentProfile | null;
  scholarships: ScholarshipItem[];
  lockedIds: string[];
  excludedIds: string[];
  offers: OfferScenario[];
  activity: ActivityEntry[];
  lastPlan: GradBuddyPlanResult | null;
}

/** Parses JSON while dropping prototype-pollution keys (__proto__, constructor, prototype). */
function safeJsonParse(raw: string): unknown {
  return JSON.parse(raw, (key, value) => {
    if (key !== '' && !isSafeRecordKey(key)) return undefined;
    return value;
  });
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  if (!/^[0-9a-f]+$/i.test(hex) || hex.length % 2 !== 0) {
    throw new Error('Corrupted cryptographic hex input');
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function derivePasswordHash(
  password: string,
  salt: Uint8Array,
  iterations = PBKDF2_ITERATIONS
): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

function readAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw || raw.length > MAX_STORAGE_BYTES) return [];
    const parsed = safeJsonParse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: StoredAccount[] = [];
    for (const item of parsed.slice(0, 50)) {
      const check = StoredAccountSchema.safeParse(item);
      if (check.success) valid.push(check.data);
    }
    return valid;
  } catch {
    return [];
  }
}

function safeSetItem(key: string, value: string): { ok: true } | { ok: false; error: string } {
  try {
    if (value.length > MAX_STORAGE_BYTES) {
      return { ok: false, error: 'Storage limit reached. Export a backup and clear old entries.' };
    }
    localStorage.setItem(key, value);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Browser storage is full or blocked. Check privacy settings.' };
  }
}

function createId(): string {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

export async function registerAccount(input: {
  fullName: string;
  email: string;
  password: string;
}): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
  const nameCheck = NameSchema.safeParse(input.fullName);
  if (!nameCheck.success) return { ok: false, error: nameCheck.error.issues[0]?.message ?? 'Invalid name' };

  const emailCheck = EmailSchema.safeParse(input.email.toLowerCase());
  if (!emailCheck.success) return { ok: false, error: emailCheck.error.issues[0]?.message ?? 'Invalid email' };

  const passCheck = PasswordSchema.safeParse(input.password);
  if (!passCheck.success) return { ok: false, error: passCheck.error.issues[0]?.message ?? 'Invalid password' };

  const accounts = readAccounts();
  if (accounts.some((a) => a.email === emailCheck.data)) {
    return { ok: false, error: 'Unable to create account with this email. Try signing in instead.' };
  }

  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const hashHex = await derivePasswordHash(passCheck.data, salt, PBKDF2_ITERATIONS);

  const account: StoredAccount = {
    id: createId(),
    fullName: nameCheck.data,
    email: emailCheck.data,
    saltHex: bytesToHex(salt),
    hashHex,
    kdfIterations: PBKDF2_ITERATIONS,
    createdAt: new Date().toISOString(),
    onboardingComplete: false,
  };

  const acctSave = safeSetItem(USERS_KEY, JSON.stringify([...accounts, account]));
  if (!acctSave.ok) return acctSave;

  const session: AuthSession = {
    userId: account.id,
    fullName: account.fullName,
    email: account.email,
    onboardingComplete: false,
    signedInAt: new Date().toISOString(),
  };
  const sessSave = safeSetItem(SESSION_KEY, JSON.stringify(session));
  if (!sessSave.ok) return sessSave;

  saveWorkspace(account.id, createEmptyWorkspace());
  return { ok: true, session };
}

export async function signInAccount(input: {
  email: string;
  password: string;
}): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
  const emailCheck = EmailSchema.safeParse(input.email.toLowerCase());
  if (!emailCheck.success || !input.password) {
    return { ok: false, error: 'Invalid email or password.' };
  }

  const accounts = readAccounts();
  const match = accounts.find((a) => a.email === emailCheck.data);
  if (!match) {
    // Dummy derivation equalizes timing against account enumeration
    const dummySalt = new Uint8Array(16);
    crypto.getRandomValues(dummySalt);
    await derivePasswordHash(input.password, dummySalt, PBKDF2_ITERATIONS);
    return { ok: false, error: 'Invalid email or password.' };
  }

  const iters = match.kdfIterations ?? LEGACY_ITERATIONS;
  const salt = hexToBytes(match.saltHex);
  const derived = await derivePasswordHash(input.password, salt, iters);
  if (!constantTimeEqual(derived, match.hashHex)) {
    return { ok: false, error: 'Invalid email or password.' };
  }

  // Opportunistically upgrade legacy 120k accounts to OWASP 600k iterations on login
  if (iters < PBKDF2_ITERATIONS) {
    const newSalt = new Uint8Array(16);
    crypto.getRandomValues(newSalt);
    const newHash = await derivePasswordHash(input.password, newSalt, PBKDF2_ITERATIONS);
    const upgraded = accounts.map((a) =>
      a.id === match.id
        ? { ...a, saltHex: bytesToHex(newSalt), hashHex: newHash, kdfIterations: PBKDF2_ITERATIONS }
        : a
    );
    safeSetItem(USERS_KEY, JSON.stringify(upgraded));
  }

  const session: AuthSession = {
    userId: match.id,
    fullName: match.fullName,
    email: match.email,
    onboardingComplete: match.onboardingComplete,
    signedInAt: new Date().toISOString(),
  };
  const sessSave = safeSetItem(SESSION_KEY, JSON.stringify(session));
  if (!sessSave.ok) return sessSave;

  return { ok: true, session };
}

export function getActiveSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw || raw.length > 4096) return null;
    const parsed = AuthSessionSchema.safeParse(safeJsonParse(raw));
    if (!parsed.success) return null;
    // Verify session references an existing valid account record
    const accounts = readAccounts();
    const match = accounts.find((a) => a.id === parsed.data.userId);
    if (!match) return null;
    return {
      ...parsed.data,
      onboardingComplete: match.onboardingComplete,
    };
  } catch {
    return null;
  }
}

export function markOnboardingComplete(userId: string): AuthSession | null {
  const accounts = readAccounts();
  const updated = accounts.map((a) =>
    a.id === userId ? { ...a, onboardingComplete: true } : a
  );
  safeSetItem(USERS_KEY, JSON.stringify(updated));
  const current = getActiveSession();
  if (!current || current.userId !== userId) return current;
  const next: AuthSession = { ...current, onboardingComplete: true };
  safeSetItem(SESSION_KEY, JSON.stringify(next));
  return next;
}

export function signOutSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function deleteAccountData(userId: string): void {
  try {
    const accounts = readAccounts().filter((a) => a.id !== userId);
    localStorage.setItem(USERS_KEY, JSON.stringify(accounts));
    localStorage.removeItem(`${WORKSPACE_PREFIX}${userId}`);
    const active = getActiveSession();
    if (!active || active.userId === userId) {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function createEmptyWorkspace(): UserWorkspace {
  return {
    profile: null,
    scholarships: [],
    lockedIds: [],
    excludedIds: [],
    offers: [],
    activity: [],
    lastPlan: null,
  };
}

function isValidPlan(plan: unknown): plan is GradBuddyPlanResult {
  if (!plan || typeof plan !== 'object') return false;
  const o = plan as Record<string, unknown>;
  return (
    typeof o.collegeId === 'string' &&
    Array.isArray(o.loans) &&
    typeof o.startingIncome === 'number' &&
    Number.isFinite(o.startingIncome) &&
    typeof o.totalBorrowed === 'number' &&
    Number.isFinite(o.totalBorrowed)
  );
}

function compactPlanForStorage(plan: GradBuddyPlanResult): GradBuddyPlanResult {
  return {
    ...plan,
    monthlySeries: [],
    details: [],
  };
}

function isValidOffer(item: unknown): item is OfferScenario {
  if (!item || typeof item !== 'object') return false;
  const o = item as Record<string, unknown>;
  if (
    typeof o.id !== 'string' ||
    typeof o.label !== 'string' ||
    typeof o.knapsackSavings !== 'number' ||
    !Number.isFinite(o.knapsackSavings) ||
    typeof o.netBorrowedAfterStack !== 'number' ||
    !Number.isFinite(o.netBorrowedAfterStack)
  ) {
    return false;
  }
  const profCheck = StudentProfileSchema.safeParse(o.profile);
  if (!profCheck.success) return false;
  return isValidPlan(o.plan);
}

/** Strips heavy unused monthly arrays before persisting saved offer comparisons. */
function compactOfferForStorage(offer: OfferScenario): OfferScenario {
  return {
    ...offer,
    plan: compactPlanForStorage(offer.plan),
  };
}

export function loadWorkspace(userId: string): UserWorkspace {
  try {
    const raw = localStorage.getItem(`${WORKSPACE_PREFIX}${userId}`);
    if (!raw || raw.length > MAX_STORAGE_BYTES) return createEmptyWorkspace();
    const p = safeJsonParse(raw);
    if (!p || typeof p !== 'object') return createEmptyWorkspace();
    const obj = p as Record<string, unknown>;

    const profRes = StudentProfileSchema.safeParse(obj.profile);
    const scholarships: ScholarshipItem[] = [];
    if (Array.isArray(obj.scholarships)) {
      for (const s of obj.scholarships.slice(0, MAX_SCHOLARSHIPS)) {
        const sc = ScholarshipItemSchema.safeParse(s);
        if (sc.success) scholarships.push(sc.data);
      }
    }
    const activity: ActivityEntry[] = [];
    if (Array.isArray(obj.activity)) {
      for (const a of obj.activity.slice(0, MAX_ACTIVITY)) {
        const ac = ActivityEntrySchema.safeParse(a);
        if (ac.success) activity.push(ac.data);
      }
    }
    const offers: OfferScenario[] = Array.isArray(obj.offers)
      ? obj.offers.filter(isValidOffer).slice(0, MAX_OFFERS)
      : [];

    return {
      profile: profRes.success ? profRes.data : null,
      scholarships,
      lockedIds: Array.isArray(obj.lockedIds)
        ? obj.lockedIds.filter((x): x is string => typeof x === 'string' && x.length <= 80).slice(0, MAX_SCHOLARSHIPS)
        : [],
      excludedIds: Array.isArray(obj.excludedIds)
        ? obj.excludedIds.filter((x): x is string => typeof x === 'string' && x.length <= 80).slice(0, MAX_SCHOLARSHIPS)
        : [],
      offers,
      activity,
      lastPlan: isValidPlan(obj.lastPlan) ? obj.lastPlan : null,
    };
  } catch {
    return createEmptyWorkspace();
  }
}

export function saveWorkspace(userId: string, ws: UserWorkspace): { ok: true } | { ok: false; error: string } {
  const compacted: UserWorkspace = {
    ...ws,
    scholarships: ws.scholarships.slice(0, MAX_SCHOLARSHIPS),
    offers: ws.offers.slice(0, MAX_OFFERS).map(compactOfferForStorage),
    activity: ws.activity.slice(0, MAX_ACTIVITY),
    lastPlan: ws.lastPlan ? compactPlanForStorage(ws.lastPlan) : null,
  };
  return safeSetItem(`${WORKSPACE_PREFIX}${userId}`, JSON.stringify(compacted));
}

export function getWorkspaceStorageBytes(userId: string): number {
  try {
    const raw = localStorage.getItem(`${WORKSPACE_PREFIX}${userId}`);
    return raw ? new TextEncoder().encode(raw).length : 0;
  } catch {
    return 0;
  }
}

export function createActivityEntry(
  type: ActivityEntry['type'],
  title: string,
  detail: string
): ActivityEntry {
  return {
    id: createId(),
    type,
    title: title.slice(0, 120),
    detail: detail.slice(0, 240),
    timestamp: new Date().toISOString(),
  };
}
