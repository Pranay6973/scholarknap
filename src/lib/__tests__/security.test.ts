import { describe, expect, it } from 'vitest';
import { isSafeHttpsUrl, sanitizeMultiLine, sanitizeSingleLine } from '@/lib/format';
import { generateAppealLetter } from '@/lib/appealLetter';
import { decodeShareHash, encodeShareHash } from '@/lib/shareState';

describe('security & validation helpers', () => {
  it('blocks dangerous URL schemes and unauthorized hosts', () => {
    expect(isSafeHttpsUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpsUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeHttpsUrl('http://gradbuddy.io/plan')).toBe(false);
    expect(isSafeHttpsUrl('https://evil.example.com/phish', ['gradbuddy.io'])).toBe(false);
    expect(isSafeHttpsUrl('https://uat.gradbuddy.io/undergrad-planner?plan=abc', ['uat.gradbuddy.io'])).toBe(true);
  });

  it('sanitizes control characters and enforces max length', () => {
    expect(sanitizeSingleLine('Alice\r\nBcc:evil@x.com', 20)).toBe('Alice  Bcc:evil@x.co');
    expect(sanitizeMultiLine('Hello\0World', 50)).toBe('HelloWorld');
  });

  it('round-trips valid share hashes and rejects tampered payloads', () => {
    const hash = encodeShareHash({
      v: 1,
      div: 'college',
      cid: '228778',
      cname: 'UT Austin',
      cstate: 'TX',
      cip: '11.07',
      mname: 'Computer Science',
      deg: 'bachelors',
      hs: 'TX',
      hou: 'on_campus',
      yrs: 4,
      hb: 20,
      t22: false,
      tags: ['college', 'stem'],
      rm: 'balanced',
    });
    const decoded = decodeShareHash(hash);
    expect(decoded?.cid).toBe('228778');
    expect(decoded?.inc).toBeUndefined(); // no income leaked unless opted in

    expect(decodeShareHash('#plan=!!!invalid!!!')).toBeNull();
    expect(decodeShareHash('#plan=' + 'a'.repeat(3000))).toBeNull();
  });

  it('builds safe appeal letters with sanitized inputs', () => {
    const letter = generateAppealLetter({
      studentName: 'Maya\r\nInjected',
      recipientOffice: 'Aid Office',
      collegeName: 'UT Austin',
      netPriceGap: 4500,
      competingOfferSchool: 'UT Dallas',
      competingOfferNetPrice: 12000,
      circumstance: 'competing-offer',
      additionalNotes: 'Working 12 hrs/wk.',
      externalScholarshipsTotal: 9000,
    });
    expect(letter).toContain('Maya  Injected');
    expect(letter).toContain('$4,500');
    expect(letter).toContain('$9,000');
    expect(letter).toContain('UT Dallas');
  });
});
