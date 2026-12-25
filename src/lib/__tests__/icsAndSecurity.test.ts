import { describe, expect, it } from 'vitest';
import { isSafeRecordKey, neutralizeCsvFormula } from '@/lib/format';
import { generateScholarshipCalendarIcs } from '@/lib/icsExport';
import type { KnapsackItemResult } from '@/types/gradbuddy';

describe('calendar export & hacker-defense helpers', () => {
  it('escapes CRLF, commas, and semicolons in RFC-5545 .ics export', () => {
    const items: KnapsackItemResult[] = [
      {
        item: {
          id: 'evil;id\r\nINJECTED',
          name: 'Grant, Test\r\nBEGIN:VALARM',
          provider: 'Civic;Org',
          category: 'Community',
          annualAmount: 2500,
          isRecurring: true,
          effortHours: 3,
          winProbability: 0.5,
          deadlineWindow: 'Mar 15, 2027',
          tags: ['college'],
          sourceUrl: 'https://example.org/grant',
          tip: '',
        },
        totalPotentialValue: 10000,
        expectedValue: 5000,
        evPerHour: 1667,
        selected: true,
        locked: false,
      },
    ];
    const ics = generateScholarshipCalendarIcs(items);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('DTSTART;VALUE=DATE:20270315');
    expect(ics).toContain('SUMMARY:Apply: Grant\\, Test BEGIN:VALARM');
    expect(ics).not.toMatch(/SUMMARY:[^\r\n]*\r\nBEGIN:VALARM/);
    expect(ics).toContain('UID:evilidINJECTED-0@scholarknap.local');
  });

  it('neutralizes CSV spreadsheet formula injection', () => {
    expect(neutralizeCsvFormula('=CMD|\' /C calc\'!A0')).toBe('\'=CMD|\' /C calc\'!A0');
    expect(neutralizeCsvFormula('+1+1')).toBe('\'+1+1');
    expect(neutralizeCsvFormula('@SUM(1+1)')).toBe('\'@SUM(1+1)');
    expect(neutralizeCsvFormula('-100')).toBe('\'-100');
    expect(neutralizeCsvFormula('Normal Scholarship')).toBe('Normal Scholarship');
  });

  it('blocks prototype pollution keys', () => {
    expect(isSafeRecordKey('__proto__')).toBe(false);
    expect(isSafeRecordKey('constructor')).toBe(false);
    expect(isSafeRecordKey('prototype')).toBe(false);
    expect(isSafeRecordKey('collegeName')).toBe(true);
  });
});
