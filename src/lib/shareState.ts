import { DegreeTypeSchema, HousingSchema, type EligibilityTag } from '@/types/gradbuddy';
import { z } from 'zod';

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

/**
 * Intentionally excludes sensitive PII by default (no student name, optional income).
 * Validates strictly with Zod on decode to defend against URL tampering.
 */
export const SharePayloadSchema = z.object({
  v: z.literal(1),
  div: z.enum(['high-school', 'college']),
  cid: z.string().regex(/^\d{1,12}$/),
  cname: z.string().max(120),
  cstate: z.string().max(2),
  cip: z.string().max(10),
  mname: z.string().max(100),
  deg: DegreeTypeSchema,
  hs: z.string().max(2),
  hou: HousingSchema,
  yrs: z.number().int().min(1).max(6),
  hb: z.number().min(0).max(80),
  t22: z.boolean(),
  tags: z.array(EligibilityTagSchema).max(8),
  rm: z.enum(['balanced', 'conservative', 'upside']),
  inc: z.number().min(0).max(2000000).optional(),
});

export type SharePayload = z.infer<typeof SharePayloadSchema>;

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodeShareHash(payload: SharePayload): string {
  const validated = SharePayloadSchema.parse(payload);
  return `#plan=${toBase64Url(JSON.stringify(validated))}`;
}

export function decodeShareHash(hash: string): SharePayload | null {
  try {
    if (!hash || !hash.startsWith('#plan=')) return null;
    const raw = hash.slice(6);
    if (raw.length > 2000) return null; // guard against oversized hash payloads
    const json = JSON.parse(fromBase64Url(raw));
    const parsed = SharePayloadSchema.safeParse(json);
    if (!parsed.success) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

export function defaultTagsForDivision(division: 'high-school' | 'college'): EligibilityTag[] {
  return division === 'high-school'
    ? ['high-school', 'need-based', 'community', 'first-gen', 'merit']
    : ['college', 'need-based', 'stem', 'community', 'first-gen', 'transfer'];
}
