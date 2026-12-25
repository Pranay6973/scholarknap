import { z } from 'zod';
import type { ActivityEntry, OfferScenario, ScholarshipItem, StudentProfile } from '@/types/gradbuddy';

const USERS_KEY = 'scholarknap_accounts_v2';
const SESSION_KEY = 'scholarknap_session_v2';
const WORKSPACE_PREFIX = 'scholarknap_workspace_v2_';

export interface StoredAccount {
  id: string;
  fullName: string;
  email: string;
  saltHex: string;
  hashHex: string;
  createdAt: string;
  onboardingComplete: boolean;
}

export interface AuthSession {
  userId: string;
  fullName: string;
  email: string;
  onboardingComplete: boolean;
  signedInAt: string;
}

export interface UserWorkspace {
  profile: StudentProfile | null;
  scholarships: ScholarshipItem[];
  lockedIds: string[];
  excludedIds: string[];
  offers: OfferScenario[];
  activity: ActivityEntry[];
}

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

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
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

async function derivePasswordHash(password: string, salt: Uint8Array): Promise<string> {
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
      iterations: 120_000,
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
    if (!raw || raw.length > 500_000) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (a): a is StoredAccount =>
        Boolean(a) &&
        typeof a.id === 'string' &&
        typeof a.email === 'string' &&
        typeof a.fullName === 'string' &&
        typeof a.saltHex === 'string' &&
        typeof a.hashHex === 'string' &&
        typeof a.createdAt === 'string' &&
        typeof a.onboardingComplete === 'boolean'
    );
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredAccount[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(accounts));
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
    return { ok: false, error: 'An account with this email already exists on this device. Please sign in.' };
  }

  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const hashHex = await derivePasswordHash(passCheck.data, salt);

  const account: StoredAccount = {
    id: createId(),
    fullName: nameCheck.data,
    email: emailCheck.data,
    saltHex: bytesToHex(salt),
    hashHex,
    createdAt: new Date().toISOString(),
    onboardingComplete: false,
  };

  writeAccounts([...accounts, account]);
  const session: AuthSession = {
    userId: account.id,
    fullName: account.fullName,
    email: account.email,
    onboardingComplete: false,
    signedInAt: new Date().toISOString(),
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));

  // Initialize a completely EMPTY workspace — zero mock data, zero pre-populated activity
  saveWorkspace(account.id, createEmptyWorkspace());
  return { ok: true, session };
}

export async function signInAccount(input: {
  email: string;
  password: string;
}): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
  const emailCheck = EmailSchema.safeParse(input.email.toLowerCase());
  if (!emailCheck.success) return { ok: false, error: 'Enter a valid email address.' };
  if (!input.password) return { ok: false, error: 'Enter your password.' };

  const accounts = readAccounts();
  const match = accounts.find((a) => a.email === emailCheck.data);
  if (!match) {
    return { ok: false, error: 'No local account found for this email. Create an account first.' };
  }

  const salt = hexToBytes(match.saltHex);
  const derived = await derivePasswordHash(input.password, salt);
  if (!constantTimeEqual(derived, match.hashHex)) {
    return { ok: false, error: 'Incorrect password. Please try again.' };
  }

  const session: AuthSession = {
    userId: match.id,
    fullName: match.fullName,
    email: match.email,
    onboardingComplete: match.onboardingComplete,
    signedInAt: new Date().toISOString(),
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return { ok: true, session };
}

export function getActiveSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const s = parsed as Record<string, unknown>;
    if (typeof s.userId !== 'string' || typeof s.email !== 'string' || typeof s.fullName !== 'string') {
      return null;
    }
    return {
      userId: s.userId,
      fullName: s.fullName,
      email: s.email,
      onboardingComplete: Boolean(s.onboardingComplete),
      signedInAt: typeof s.signedInAt === 'string' ? s.signedInAt : new Date().toISOString(),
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
  writeAccounts(updated);
  const current = getActiveSession();
  if (!current || current.userId !== userId) return current;
  const next: AuthSession = { ...current, onboardingComplete: true };
  localStorage.setItem(SESSION_KEY, JSON.stringify(next));
  return next;
}

export function signOutSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function deleteAccountData(userId: string): void {
  const accounts = readAccounts().filter((a) => a.id !== userId);
  writeAccounts(accounts);
  localStorage.removeItem(`${WORKSPACE_PREFIX}${userId}`);
  const active = getActiveSession();
  if (active?.userId === userId) {
    localStorage.removeItem(SESSION_KEY);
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
  };
}

export function loadWorkspace(userId: string): UserWorkspace {
  try {
    const raw = localStorage.getItem(`${WORKSPACE_PREFIX}${userId}`);
    if (!raw || raw.length > 500_000) return createEmptyWorkspace();
    const p = JSON.parse(raw) as Partial<UserWorkspace>;
    return {
      profile: p.profile && typeof p.profile === 'object' ? p.profile : null,
      scholarships: Array.isArray(p.scholarships) ? p.scholarships : [],
      lockedIds: Array.isArray(p.lockedIds) ? p.lockedIds.filter((x): x is string => typeof x === 'string') : [],
      excludedIds: Array.isArray(p.excludedIds) ? p.excludedIds.filter((x): x is string => typeof x === 'string') : [],
      offers: Array.isArray(p.offers) ? p.offers.slice(0, 4) : [],
      activity: Array.isArray(p.activity) ? p.activity.slice(0, 100) : [],
    };
  } catch {
    return createEmptyWorkspace();
  }
}

export function saveWorkspace(userId: string, ws: UserWorkspace): void {
  try {
    localStorage.setItem(`${WORKSPACE_PREFIX}${userId}`, JSON.stringify(ws));
  } catch {
    // Ignore storage quota errors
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
    title,
    detail,
    timestamp: new Date().toISOString(),
  };
}
